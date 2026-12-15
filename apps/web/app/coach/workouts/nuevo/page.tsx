"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import { DesktopShell } from "@/components/layout/desktop-shell";
import { useWorkoutWizard } from "./_hooks/use-workout-wizard";
import { useWizardCatalog } from "./_hooks/use-wizard-catalog";
import { useWizardPlace } from "./_hooks/use-wizard-place";
import { placeWorkoutOnPlan } from "./_lib/save-workout";
import { parsePlaceQuery } from "./_lib/wizard-place";
import {
  WizardClock,
  WizardExercises,
  WizardExtras,
  WizardFooter,
  WizardMuscles,
  WizardPlace,
  WizardProgress,
  WizardSets,
  WizardType,
} from "./_components";
import "./_styles.css";

const EXTRA_COPY = {
  warmup: {
    heading: "Calentamiento",
    sub: "Movilidad y activación. Un tap agrega, sin series.",
  },
  cooldown: {
    heading: "Estiramiento",
    sub: "Vuelta a la calma. Un tap agrega, sin series.",
  },
} as const;

export default function NewWorkoutPage() {
  const { api, user } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const placeInitial = useMemo(() => parsePlaceQuery(searchParams), [searchParams]);
  const wizard = useWorkoutWizard();
  const place = useWizardPlace(wizard.step === "place", placeInitial);
  const [search, setSearch] = useState("");
  const pickingExtra = wizard.step === "extras" && wizard.extraEdit !== null;
  const catalog = useWizardCatalog(
    wizard.muscles,
    search,
    wizard.step === "exercises" || pickingExtra,
    pickingExtra || wizard.kind === "intervals" ? "all" : "muscles",
  );
  const workIds = useMemo(() => new Set(wizard.picked.map((item) => item.id)), [wizard.picked]);
  const extraKind = wizard.extraEdit;
  const extraList = extraKind === "cooldown" ? wizard.cooldown : wizard.warmup;
  const extraIds = useMemo(() => new Set(extraList.map((item) => item.id)), [extraList]);

  const canNext =
    wizard.step === "clock" ||
    wizard.step === "extras" ||
    wizard.step === "place" ||
    (wizard.step === "muscles" && wizard.muscles.length > 0) ||
    (wizard.step === "exercises" && wizard.picked.length > 0) ||
    (wizard.step === "sets" && wizard.picked.length > 0);

  const nextLabel = pickingExtra
    ? `Listo (${extraList.length})`
    : wizard.step === "type"
      ? "Elegí un tipo"
    : wizard.step === "clock"
      ? "Elegir ejercicios"
      : wizard.step === "muscles"
        ? "Ver ejercicios"
        : wizard.step === "exercises"
          ? wizard.kind === "intervals"
            ? `Siguiente (${wizard.picked.length}/2)`
            : `Series (${wizard.picked.length})`
          : wizard.step === "sets"
            ? "Siguiente"
            : wizard.step === "extras"
              ? "Siguiente"
              : place.planId
                ? "Poner en el plan"
                : "Guardar sin plan";

  async function handleNext() {
    if (pickingExtra) {
      wizard.setExtraEdit(null);
      setSearch("");
      return;
    }
    if (wizard.step !== "place") {
      wizard.goNext();
      return;
    }
    try {
      const created = await wizard.save();
      if (place.planId) {
        await placeWorkoutOnPlan(api, {
          planId: place.planId,
          weekNumber: place.weekNumber,
          sortOrder: place.day,
          workoutTemplateId: created.id,
        });
        toast.success("Entreno en el plan");
        router.push(`/coach/planes/${place.planId}`);
        return;
      }
      toast.success("Entrenamiento listo");
      router.push("/coach/workouts");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "No se pudo guardar");
    }
  }

  return (
    <DesktopShell
      active="templates"
      title="Nuevo entrenamiento"
      subtitle={wizard.kind === "intervals" ? "Camino rápido · intervalos" : "Camino rápido"}
      coachName={user?.name ?? "Coach"}
    >
      <div className="workout-wizard">
        <WizardProgress step={wizard.step} kind={wizard.kind} />
        {wizard.step === "type" && (
          <WizardType onChooseStrength={() => wizard.chooseKind("strength")} onChooseIntervals={() => wizard.chooseKind("intervals")} />
        )}
        {wizard.step === "clock" && (
          <WizardClock
            presetId={wizard.presetId}
            rounds={wizard.rounds}
            onPreset={wizard.setPresetId}
            onRounds={wizard.setRounds}
          />
        )}
        {wizard.step === "muscles" && (
          <WizardMuscles selected={wizard.muscles} onToggle={wizard.toggleMuscle} />
        )}
        {wizard.step === "exercises" && (
          <WizardExercises
            items={catalog.items}
            loading={catalog.loading}
            error={catalog.error}
            search={search}
            onSearch={setSearch}
            selectedIds={workIds}
            onToggle={wizard.toggleExercise}
            heading={wizard.kind === "intervals" ? "Uno o dos ejercicios" : undefined}
            sub={wizard.kind === "intervals" ? "El nombre va grande en el reloj. Si hay dos, alternan cada ronda." : undefined}
            emptyTitle={wizard.kind === "intervals" ? "Buscá un movimiento" : undefined}
            emptyBody={wizard.kind === "intervals" ? "Burpees, plancha, mountain climbers…" : undefined}
          />
        )}
        {wizard.step === "sets" && (
          <WizardSets
            title={wizard.title}
            suggested={wizard.suggested}
            onTitle={wizard.setTitle}
            exercises={wizard.picked}
            onChange={wizard.updatePicked}
            onRemove={wizard.removePicked}
          />
        )}
        {wizard.step === "extras" && !pickingExtra && (
          <WizardExtras
            warmup={wizard.warmup}
            cooldown={wizard.cooldown}
            onEdit={(kind) => {
              setSearch("");
              wizard.setExtraEdit(kind);
            }}
          />
        )}
        {pickingExtra && extraKind && (
          <WizardExercises
            items={catalog.items}
            loading={catalog.loading}
            error={catalog.error}
            search={search}
            onSearch={setSearch}
            selectedIds={extraIds}
            onToggle={(exercise) => wizard.toggleExtra(extraKind, exercise)}
            heading={EXTRA_COPY[extraKind].heading}
            sub={EXTRA_COPY[extraKind].sub}
            emptyTitle="Buscá un movimiento"
            emptyBody="Escribí movilidad, estiramiento o el nombre del ejercicio."
          />
        )}
        {wizard.step === "place" && (
          <WizardPlace
            plans={place.plans}
            loading={place.loading}
            error={place.error}
            planId={place.planId}
            weekNumber={place.weekNumber}
            day={place.day}
            selected={place.selected}
            onPlan={place.setPlanId}
            onWeek={place.setWeekNumber}
            onDay={place.setDay}
          />
        )}
        <WizardFooter
          canBack={wizard.step !== "type"}
          canNext={canNext}
          nextLabel={nextLabel}
          saving={wizard.saving}
          onBack={() => {
            if (pickingExtra) setSearch("");
            wizard.goBack();
          }}
          onNext={() => {
            void handleNext();
          }}
        />
      </div>
    </DesktopShell>
  );
}

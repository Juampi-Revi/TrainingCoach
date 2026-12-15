import { useCallback, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth";
import {
  DEFAULT_INTERVAL_ROUNDS,
  INTERVAL_PRESETS,
  nextStep,
  prevStep,
  suggestedIntervalTitle,
  suggestedWorkoutTitle,
  type IntervalPresetId,
  type WizardKind,
  type WizardStep,
} from "../_lib/wizard-title";
import { toggleIntervalPick, togglePick } from "../_lib/picked";
import { saveIntervalWorkout, saveStrengthWorkout } from "../_lib/save-workout";
import type { CatalogExercise, ExtraBlockKind, PickedExercise } from "../_lib/wizard-types";

export function useWorkoutWizard() {
  const { api } = useAuth();
  const [kind, setKind] = useState<WizardKind | null>(null);
  const [step, setStep] = useState<WizardStep>("type");
  const [presetId, setPresetId] = useState<IntervalPresetId>("20-10");
  const [rounds, setRounds] = useState(DEFAULT_INTERVAL_ROUNDS);
  const [muscles, setMuscles] = useState<string[]>([]);
  const [picked, setPicked] = useState<PickedExercise[]>([]);
  const [warmup, setWarmup] = useState<PickedExercise[]>([]);
  const [cooldown, setCooldown] = useState<PickedExercise[]>([]);
  const [extraEdit, setExtraEdit] = useState<ExtraBlockKind | null>(null);
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const preset = INTERVAL_PRESETS.find((item) => item.id === presetId) ?? INTERVAL_PRESETS[0];
  const suggested = useMemo(
    () => (kind === "intervals" ? suggestedIntervalTitle(preset.work, preset.rest, rounds) : suggestedWorkoutTitle(muscles)),
    [kind, muscles, preset.rest, preset.work, rounds],
  );

  const chooseKind = useCallback((next: WizardKind) => {
    setKind(next); setPicked([]); setMuscles([]); setTitle("");
    setStep(next === "intervals" ? "clock" : "muscles");
  }, []);
  const toggleMuscle = useCallback((key: string) => {
    setMuscles((prev) => (prev.includes(key) ? prev.filter((m) => m !== key) : [...prev, key]));
  }, []);
  const toggleExercise = useCallback((exercise: CatalogExercise) => {
    setPicked((prev) => (kind === "intervals" ? toggleIntervalPick(prev, exercise) : togglePick(prev, exercise, false)));
  }, [kind]);
  const toggleExtra = useCallback((extra: ExtraBlockKind, exercise: CatalogExercise) => {
    (extra === "warmup" ? setWarmup : setCooldown)((prev) => togglePick(prev, exercise, true));
  }, []);
  const updatePicked = useCallback((id: string, patch: Partial<PickedExercise>) => {
    setPicked((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }, []);
  const removePicked = useCallback((id: string) => setPicked((prev) => prev.filter((item) => item.id !== id)), []);
  const goNext = useCallback(() => {
    const next = nextStep(step, kind);
    if (!next) return;
    if ((next === "sets" || (kind === "intervals" && next === "place")) && !title.trim()) setTitle(suggested);
    setStep(next);
  }, [kind, step, suggested, title]);
  const goBack = useCallback(() => {
    if (extraEdit) { setExtraEdit(null); return; }
    const prev = prevStep(step, kind);
    if (prev) setStep(prev);
  }, [extraEdit, kind, step]);
  const save = useCallback(async () => {
    setSaving(true);
    try {
      if (kind === "intervals") {
        return await saveIntervalWorkout(api, {
          title: title.trim() || suggested,
          workSeconds: preset.work, restSeconds: preset.rest, rounds,
          intervalType: preset.intervalType, exercises: picked,
        });
      }
      return await saveStrengthWorkout(api, { title: title.trim() || suggested, muscles, exercises: picked, warmup, cooldown });
    } finally { setSaving(false); }
  }, [api, cooldown, kind, muscles, picked, preset, rounds, suggested, title, warmup]);

  return {
    kind, chooseKind, presetId, setPresetId, preset, rounds, setRounds,
    step, muscles, toggleMuscle, picked, toggleExercise, updatePicked, removePicked,
    warmup, cooldown, extraEdit, setExtraEdit, toggleExtra, title, setTitle, suggested, saving, goNext, goBack, save,
  };
}

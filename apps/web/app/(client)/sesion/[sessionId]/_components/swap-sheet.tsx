"use client";

import { useMemo, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import { Icon } from "@/components/ui";
import { GYM_EQUIPMENT_OPTIONS, MUSCLE_LABEL } from "@/lib/constants";
import type { GymEquipmentProfile, SessionExercise } from "@regen/types";
import { useSwapSuggestions } from "../_hooks/use-swap-suggestions";
import "./swap-sheet.css";

function defaultGym(ex: SessionExercise): GymEquipmentProfile {
  const text = `${ex.exercise.equipment ?? ""} ${ex.exercise.name}`.toLowerCase();
  if (/m[aá]quina|machine|prensa|polea|cable/.test(text)) return "free_weights";
  if (/corporal|bodyweight/.test(text)) return "bodyweight";
  return "free_weights";
}

export function SwapSheet({
  ex, sessionId, onSwapped, onClose,
}: {
  ex: SessionExercise; sessionId: string; onSwapped: () => void; onClose: () => void;
}) {
  const { api } = useAuth();
  const toast = useToast();
  const [gym, setGym] = useState<GymEquipmentProfile>(() => defaultGym(ex));
  const [swapping, setSwapping] = useState<string | null>(null);
  const { data, loading } = useSwapSuggestions(sessionId, ex.id, gym);

  const coachIds = useMemo(() => new Set(ex.alternatives.map((alt) => alt.exerciseId)), [ex.alternatives]);
  const suggestions = (data?.suggestions ?? []).filter((row) => {
    if (row.exerciseId && (coachIds.has(row.exerciseId) || row.exerciseId === ex.exercise.id)) return false;
    return true;
  });
  const inApp = suggestions.filter((row) => row.inCatalog && row.exerciseId);
  const ideas = suggestions.filter((row) => !row.inCatalog || !row.exerciseId);

  async function doSwap(alt: { exerciseId: string | null; name: string }, swapReason: string) {
    const key = alt.exerciseId ?? alt.name;
    setSwapping(key);
    try {
      await api.patch(`/client/sessions/${sessionId}/exercises/${ex.id}`, {
        swapExerciseId: alt.exerciseId ?? undefined,
        swapName: alt.exerciseId ? undefined : alt.name,
        gym,
        swapReason,
      });
      toast.success("Ejercicio reemplazado");
      onSwapped();
      onClose();
    } catch {
      toast.error("No se pudo cambiar el ejercicio");
    } finally {
      setSwapping(null);
    }
  }

  return (
    <div className="swap-sheet-backdrop" onClick={onClose}>
      <div className="swap-sheet" onClick={(e) => e.stopPropagation()}>
        <h2 className="swap-sheet-title">Reemplazar ejercicio</h2>
        <p className="swap-sheet-sub">
          ¿Con qué entrenás hoy en lugar de <strong>{ex.exercise.name}</strong>?
        </p>

        <div className="swap-sheet-gym">
          {GYM_EQUIPMENT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`swap-sheet-chip${gym === opt.id ? " on" : ""}`}
              onClick={() => setGym(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {ex.alternatives.length > 0 && (
          <>
            <div className="swap-sheet-section">Del coach</div>
            {ex.alternatives.map((alt, i) => (
              <SwapChoiceRow
                key={alt.exerciseId}
                title={alt.name}
                meta={alt.primaryMuscle ? MUSCLE_LABEL[alt.primaryMuscle] ?? alt.primaryMuscle : null}
                tag={i === 0 ? "Recomendado" : null}
                equipment={alt.equipment}
                dim={!!swapping && swapping !== alt.exerciseId}
                busy={swapping === alt.exerciseId}
                icon="dumbbell"
                onClick={() => doSwap(alt, "coach_alt")}
              />
            ))}
          </>
        )}

        {loading && <div className="swap-sheet-loading">Buscando reemplazos…</div>}
        {!loading && inApp.length === 0 && ideas.length === 0 && (
          <div className="swap-sheet-empty">
            No encontramos un reemplazo con ese equipo. Probá otra opción arriba.
          </div>
        )}
        {!loading && inApp.length > 0 && (
          <>
            <div className="swap-sheet-section">En la app</div>
            {inApp.map((alt) => (
              <SwapChoiceRow
                key={alt.exerciseId ?? alt.name}
                title={alt.name}
                meta={alt.reason}
                equipment={alt.equipment}
                dim={!!swapping && swapping !== alt.exerciseId}
                busy={swapping === alt.exerciseId}
                icon="repeat"
                onClick={() => doSwap(alt, `assistant:${gym}`)}
              />
            ))}
          </>
        )}

        {!loading && ideas.length > 0 && (
          <>
            <div className="swap-sheet-section">Si no está en la app</div>
            <p className="swap-sheet-hint">
              El mejor reemplazo a veces no está cargado. Si lo elegís, lo agregamos a esta sesión para que registres series.
            </p>
            {ideas.map((alt) => (
              <SwapChoiceRow
                key={alt.name}
                title={alt.name}
                meta={alt.reason}
                tag="Se agrega a tu sesión"
                equipment={alt.equipment}
                dim={!!swapping && swapping !== alt.name}
                busy={swapping === alt.name}
                icon="repeat"
                onClick={() => doSwap(alt, `playbook:${gym}`)}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}

function SwapChoiceRow({
  title, meta, tag, equipment, dim, busy, icon, onClick,
}: {
  title: string;
  meta: string | null;
  tag?: string | null;
  equipment: string | null;
  dim: boolean;
  busy: boolean;
  icon: "dumbbell" | "repeat";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`swap-sheet-row${dim ? " dim" : ""}`}
      disabled={busy || dim}
      onClick={onClick}
    >
      <div className="swap-sheet-thumb">
        <Icon name={icon} size={16} color={icon === "repeat" ? "var(--lime)" : "var(--text-mute)"} />
      </div>
      <div style={{ flex: 1 }}>
        <div className="swap-sheet-name">{title}</div>
        <div className="swap-sheet-meta">
          {meta && <span>{meta}</span>}
          {tag && <span className="swap-sheet-tag">{tag}</span>}
          {equipment && <span className="swap-sheet-equip">{equipment}</span>}
        </div>
      </div>
      {busy ? (
        <span className="swap-sheet-equip">Cambiando…</span>
      ) : (
        <Icon name="chevR" size={14} color="var(--text-mute)" />
      )}
    </button>
  );
}

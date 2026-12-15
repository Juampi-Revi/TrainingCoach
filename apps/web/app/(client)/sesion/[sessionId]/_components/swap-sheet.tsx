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
  const catalog = (data?.suggestions ?? []).filter((row) => !coachIds.has(row.exerciseId) && row.exerciseId !== ex.exercise.id);

  async function doSwap(altExerciseId: string, swapReason: string) {
    setSwapping(altExerciseId);
    try {
      await api.patch(`/client/sessions/${sessionId}/exercises/${ex.id}`, {
        swapExerciseId: altExerciseId,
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
              <button
                key={alt.exerciseId}
                type="button"
                className={`swap-sheet-row${swapping && swapping !== alt.exerciseId ? " dim" : ""}`}
                disabled={!!swapping}
                onClick={() => doSwap(alt.exerciseId, "coach_alt")}
              >
                <div className="swap-sheet-thumb">
                  <Icon name="dumbbell" size={16} color="var(--text-mute)" />
                </div>
                <div style={{ flex: 1 }}>
                  <div className="swap-sheet-name">{alt.name}</div>
                  <div className="swap-sheet-meta">
                    {alt.primaryMuscle && <span>{MUSCLE_LABEL[alt.primaryMuscle] ?? alt.primaryMuscle}</span>}
                    {i === 0 && <span className="swap-sheet-tag">Recomendado</span>}
                    {alt.equipment && <span className="swap-sheet-equip">{alt.equipment}</span>}
                  </div>
                </div>
                {swapping === alt.exerciseId ? (
                  <span className="swap-sheet-equip">Cambiando…</span>
                ) : (
                  <Icon name="chevR" size={14} color="var(--text-mute)" />
                )}
              </button>
            ))}
          </>
        )}

        <div className="swap-sheet-section">Según tu gym</div>
        {loading && <div className="swap-sheet-loading">Buscando reemplazos…</div>}
        {!loading && catalog.length === 0 && (
          <div className="swap-sheet-empty">
            No encontramos un reemplazo con ese equipo. Probá otra opción arriba.
          </div>
        )}
        {!loading && catalog.map((alt) => (
          <button
            key={alt.exerciseId}
            type="button"
            className={`swap-sheet-row${swapping && swapping !== alt.exerciseId ? " dim" : ""}`}
            disabled={!!swapping}
            onClick={() => doSwap(alt.exerciseId, `assistant:${gym}`)}
          >
            <div className="swap-sheet-thumb">
              <Icon name="repeat" size={16} color="var(--lime)" />
            </div>
            <div style={{ flex: 1 }}>
              <div className="swap-sheet-name">{alt.name}</div>
              <div className="swap-sheet-meta">
                <span>{alt.reason}</span>
                {alt.equipment && <span className="swap-sheet-equip">{alt.equipment}</span>}
              </div>
            </div>
            {swapping === alt.exerciseId ? (
              <span className="swap-sheet-equip">Cambiando…</span>
            ) : (
              <Icon name="chevR" size={14} color="var(--text-mute)" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui";
import type { SessionExercise, WorkoutBlockSummary } from "@regen/types";
import { useIntervalClock } from "../_hooks/use-interval-clock";
import { useSounds } from "../_hooks/use-sounds";
import "./_interval-clock.css";

const PHASE_COPY = {
  prep: "Preparados",
  work: "Trabajo",
  rest: "Descanso",
} as const;

export function IntervalClock({
  block,
  exercises,
  sessionId,
  api,
  onClose,
  onSaved,
  canFinishSession,
  onFinishSession,
}: {
  block: WorkoutBlockSummary;
  exercises: SessionExercise[];
  sessionId: string;
  api: { put: (url: string, body: Record<string, unknown>) => Promise<unknown> };
  onClose: () => void;
  onSaved: () => void;
  canFinishSession?: boolean;
  onFinishSession?: () => void;
}) {
  const clock = useIntervalClock({ block, exercises, sessionId, api, onSaved });
  const { playStart, playComplete, playWorkPhase, playRestPhase, playCountdown } = useSounds();
  const [closeIn, setCloseIn] = useState(3);

  useEffect(() => {
    if (clock.started) playStart();
  }, [clock.started, playStart]);

  useEffect(() => {
    if (!clock.started || clock.done) return;
    if (clock.phase === "work") playWorkPhase();
    if (clock.phase === "rest") playRestPhase();
  }, [clock.phase, clock.started, clock.done, playWorkPhase, playRestPhase]);

  useEffect(() => {
    if (!clock.started || clock.paused || clock.done) return;
    playCountdown(clock.seconds);
  }, [clock.seconds, clock.started, clock.paused, clock.done, playCountdown]);

  useEffect(() => {
    if (clock.done) playComplete();
  }, [clock.done, playComplete]);

  const finishOnDone = Boolean(canFinishSession && onFinishSession);

  useEffect(() => {
    if (!clock.done || !clock.flushed) return;
    const action = finishOnDone ? onFinishSession : onClose;
    if (!action) return;
    setCloseIn(3);
    const tick = window.setInterval(() => setCloseIn((s) => s - 1), 1000);
    const close = window.setTimeout(action, 3000);
    return () => { window.clearInterval(tick); window.clearTimeout(close); };
  }, [clock.done, clock.flushed, finishOnDone, onFinishSession, onClose]);

  useEffect(() => {
    if (!clock.started || clock.done) return;
    const nav = navigator as Navigator & { wakeLock?: { request: (type: "screen") => Promise<{ release?: () => Promise<void> }> } };
    if (!nav.wakeLock?.request) return;
    let lock: { release?: () => Promise<void> } | null = null;
    let live = true;
    const grab = async () => {
      try { lock = await nav.wakeLock!.request("screen"); } catch { /* ignore */ }
    };
    void grab();
    const onVis = () => { if (live && document.visibilityState === "visible") void grab(); };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", onVis);
      void lock?.release?.();
    };
  }, [clock.started, clock.done]);

  if (exercises.length === 0) {
    return (
      <div className="interval-clock">
        <div className="interval-clock-empty">
          <p>Este bloque no tiene ejercicios.</p>
          <button type="button" className="interval-clock-btn is-pause" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    );
  }

  if (clock.done) {
    return (
      <div className="interval-clock is-work">
        <div className="interval-clock-done">
          <Icon name="check" size={40} color="var(--lime)" />
          <h2>Listo</h2>
          <p>
            {finishOnDone
              ? `Sesión lista. Cierra en ${Math.max(0, closeIn)}s.`
              : `Se guardó el bloque. Cierra en ${Math.max(0, closeIn)}s.`}
          </p>
          <button
            type="button"
            className="interval-clock-btn is-start"
            onClick={() => { if (finishOnDone) onFinishSession?.(); else onClose(); }}
          >
            {finishOnDone ? "Finalizar sesión" : "Seguir"}
          </button>
        </div>
      </div>
    );
  }

  const barPct = clock.total > 0 ? (clock.seconds / clock.total) * 100 : 0;

  return (
    <div className={`interval-clock is-${clock.phase}`}>
      <div className="interval-clock-top">
        <button type="button" className="interval-clock-close" onClick={onClose} aria-label="Cerrar">
          <Icon name="x" size={16} />
        </button>
        <div className="interval-clock-phase">{PHASE_COPY[clock.phase]}</div>
        <div className="interval-clock-count">{clock.round} / {clock.config.rounds}</div>
      </div>

      <div className="interval-clock-body">
        <h1 className="interval-clock-name">{clock.nowName}</h1>
        <div className="interval-clock-secs">{clock.seconds}</div>
        <div className="interval-clock-bar" aria-hidden="true"><span style={{ width: `${barPct}%` }} /></div>
      </div>

      <div className="interval-clock-next">
        <span>Siguiente</span>
        <strong>{clock.nextHint}</strong>
      </div>

      <div className="interval-clock-actions">
        {!clock.started ? (
          <button type="button" className="interval-clock-btn is-start" onClick={clock.start}>
            <Icon name="play" size={18} color="var(--text-on-accent)" />
            Iniciar
          </button>
        ) : (
          <button type="button" className="interval-clock-btn is-pause" onClick={clock.togglePause}>
            <Icon name={clock.paused ? "play" : "pause"} size={18} />
            {clock.paused ? "Seguir" : "Pausa"}
          </button>
        )}
      </div>
    </div>
  );
}

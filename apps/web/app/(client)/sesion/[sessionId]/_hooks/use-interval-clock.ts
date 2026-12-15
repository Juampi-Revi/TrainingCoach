import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SessionExercise, WorkoutBlockSummary } from "@regen/types";
import {
  INTERVAL_PREP_SECONDS,
  advanceIntervalClock,
  exerciseAtRound,
  intervalClockConfig,
  intervalNextHint,
  intervalNowName,
  phaseDuration,
  type IntervalClockPhase,
} from "../_lib/interval-clock";

type ClockApi = { put: (url: string, body: Record<string, unknown>) => Promise<unknown> };

export function useIntervalClock(input: {
  block: WorkoutBlockSummary;
  exercises: SessionExercise[];
  sessionId: string;
  api: ClockApi;
  onSaved: () => void;
}) {
  const { block, exercises, sessionId, api, onSaved } = input;
  const config = useMemo(() => intervalClockConfig(block, exercises), [block, exercises]);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [done, setDone] = useState(false);
  const [flushed, setFlushed] = useState(false);
  const [phase, setPhase] = useState<IntervalClockPhase>("prep");
  const [seconds, setSeconds] = useState(INTERVAL_PREP_SECONDS);
  const [round, setRound] = useState(1);
  const loggedRef = useRef(Object.fromEntries(exercises.map((ex) => [ex.id, ex.sets.length])));
  const savingRef = useRef(false);
  const phaseRef = useRef(phase);
  const roundRef = useRef(round);
  phaseRef.current = phase;
  roundRef.current = round;

  const saveWork = useCallback(async (workRound: number) => {
    const ex = exerciseAtRound(exercises, workRound);
    if (!ex || savingRef.current) return;
    savingRef.current = true;
    const nextSet = (loggedRef.current[ex.id] ?? 0) + 1;
    try {
      await api.put(`/client/sessions/${sessionId}/exercises/${ex.id}/sets/${nextSet}`, {
        durationSeconds: config.workSeconds,
      });
      loggedRef.current[ex.id] = nextSet;
      onSaved();
    } catch { /* clock keeps going */ } finally {
      savingRef.current = false;
    }
  }, [api, config.workSeconds, exercises, onSaved, sessionId]);

  useEffect(() => {
    if (!started || paused || done) return;
    const id = window.setInterval(() => {
      setSeconds((prev) => {
        if (prev > 1) return prev - 1;
        const next = advanceIntervalClock(phaseRef.current, roundRef.current, config);
        if (next.saveRound) void saveWork(next.saveRound).finally(() => { if (next.done) setFlushed(true); });
        if (next.done) {
          setDone(true);
          if (!next.saveRound) setFlushed(true);
          return 0;
        }
        setPhase(next.phase);
        setRound(next.round);
        return next.seconds;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [config, done, paused, saveWork, started]);

  const start = useCallback(() => { setStarted(true); setPaused(false); }, []);
  const togglePause = useCallback(() => setPaused((p) => !p), []);

  return {
    config, started, paused, done, flushed, phase, seconds, round,
    total: phaseDuration(phase, config),
    nowName: intervalNowName(phase, round, exercises),
    nextHint: intervalNextHint(phase, round, config, exercises),
    start, togglePause,
  };
}

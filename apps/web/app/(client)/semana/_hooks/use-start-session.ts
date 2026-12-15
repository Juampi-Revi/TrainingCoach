"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import { ApiError } from "@/lib/api";
import type { OpenSessionConflict, ReplaceOpenSession } from "@regen/types";
import { openSessionConflictFromError } from "../_lib/open-session";

export function useStartSession() {
  const { api } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [starting, setStarting] = useState(false);
  const [conflict, setConflict] = useState<OpenSessionConflict | null>(null);
  const pending = useRef<{ workoutTemplateId: string; planWeekWorkoutId: string | null } | null>(null);

  const start = useCallback(async (
    workoutTemplateId: string,
    planWeekWorkoutId: string | null,
    replaceOpenSession?: ReplaceOpenSession,
  ) => {
    pending.current = { workoutTemplateId, planWeekWorkoutId };
    setStarting(true);
    try {
      const res = await api.post<{ id: string }>("/client/sessions", {
        workoutTemplateId,
        planWeekWorkoutId,
        replaceOpenSession,
      });
      setConflict(null);
      router.push(`/sesion/${res.id}`);
    } catch (error) {
      const open = openSessionConflictFromError(error);
      if (open) {
        setConflict(open);
        return;
      }
      if (error instanceof ApiError && error.status === 409) {
        router.replace("/semana");
        return;
      }
      toast.error(error instanceof ApiError ? error.message : "No se pudo iniciar");
    } finally {
      setStarting(false);
    }
  }, [api, router, toast]);

  const resolveConflict = useCallback((action: ReplaceOpenSession) => {
    const next = pending.current;
    if (!next) return;
    void start(next.workoutTemplateId, next.planWeekWorkoutId, action);
  }, [start]);

  const dismissConflict = useCallback(() => setConflict(null), []);

  return { start, starting, conflict, resolveConflict, dismissConflict };
}

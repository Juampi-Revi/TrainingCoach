"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import { Button, StateBlock } from "@/components/ui";
import { DesktopShell } from "@/components/layout/desktop-shell";
import type { SessionDetail, Comment } from "@regen/types";
import { fmtSessionDuration } from "../../_components/_utils";
import { SessionExercises } from "./_components/session-exercises";
import { SessionComments } from "./_components/session-comments";
import "./_components/_session.css";

type CoachSessionDetail = SessionDetail & {
  client?: { id: string; name: string; email: string };
  totalVolumeKg?: number;
  previousTotalVolumeKg?: number | null;
};

export default function CoachSessionDetailPage() {
  const { api, user } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const { clientUserId, sessionId } = useParams<{
    clientUserId: string;
    sessionId: string;
  }>();
  const [session, setSession] = useState<CoachSessionDetail | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentTab, setCommentTab] = useState("Sesión");
  const [newMsg, setNewMsg] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);

  const load = useCallback(async () => {
    try {
      const [s, c] = await Promise.all([
        api.get<CoachSessionDetail>(`/coach/clients/${clientUserId}/sessions/${sessionId}`),
        api.get<Comment[]>(`/sessions/${sessionId}/comments`),
      ]);
      setSession(s);
      setComments(c);
    } catch {
      toast.error("No se pudo cargar la sesión");
    } finally {
      setLoading(false);
    }
  }, [api, clientUserId, sessionId, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (stickToBottomRef.current) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [comments, commentTab]);

  useEffect(() => {
    const isNearBottom = () =>
      typeof window !== "undefined" &&
      window.innerHeight + window.scrollY >= document.body.scrollHeight - 120;

    let cancelled = false;

    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      stickToBottomRef.current = isNearBottom();
      try {
        const c = await api.get<Comment[]>(`/sessions/${sessionId}/comments`);
        if (cancelled) return;
        setComments((prev) => {
          const prevLastId = prev[prev.length - 1]?.id;
          const nextLastId = c[c.length - 1]?.id;
          if (prev.length === c.length && prevLastId && prevLastId === nextLastId) return prev;
          return c;
        });
      } catch {
        /* poll: no molestar con toast */
      }
    };

    const interval = window.setInterval(tick, 5000);
    const onVis = () => {
      if (document.visibilityState === "visible") void tick();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [api, sessionId]);

  async function sendComment() {
    if (!newMsg.trim()) return;
    setSending(true);
    stickToBottomRef.current = true;
    try {
      const c = await api.post<Comment>(`/sessions/${sessionId}/comments`, {
        text: newMsg.trim(),
      });
      setComments((prev) => [...prev, c]);
      setNewMsg("");
    } catch {
      toast.error("No se pudo enviar el comentario");
    } finally {
      setSending(false);
    }
  }

  if (loading || !session) {
    return (
      <DesktopShell active="athletes" coachName={user?.name ?? "Coach"}>
        <StateBlock kind="loading" title="Cargando sesión…" />
      </DesktopShell>
    );
  }

  const perfAt = new Date(session.performedAt);
  const dateStr = perfAt.toLocaleDateString("es", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  const duration = fmtSessionDuration(session.performedAt, session.completedAt);
  const clientName = session.client?.name ?? "Alumno";
  const statusLabel =
    session.status === "completed" ? "Completada" : session.status === "partial" ? "Parcial" : "En curso";

  return (
    <DesktopShell
      active="athletes"
      title={session.workoutTemplate?.title ?? "Sesión"}
      subtitle={`${clientName} · ${dateStr} · ${statusLabel}${duration ? ` · ${duration}` : ""}`}
      coachName={user?.name ?? "Coach"}
      actions={
        <Button
          variant="outline"
          size="sm"
          icon="chevL"
          onClick={() => router.push(`/coach/alumnos/${clientUserId}`)}
        >
          Volver
        </Button>
      }
    >
      <div className="session-page">
        <SessionExercises session={session} />
        <SessionComments
          comments={comments}
          userId={user?.id}
          tab={commentTab}
          onTab={setCommentTab}
          draft={newMsg}
          onDraft={setNewMsg}
          sending={sending}
          onSend={() => {
            void sendComment();
          }}
          bottomRef={bottomRef}
        />
      </div>
    </DesktopShell>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui";
import type { WorkoutBlockSummary, SessionExercise } from "@regen/types";
import { blockTypeLabel } from "@/lib/constants";
import { AmrapRunner } from "./_runners/amrap-runner";
import { IntervalClock } from "./_components/interval-clock";

interface BlockRunnerProps {
  block: WorkoutBlockSummary;
  exercises: SessionExercise[];
  sessionId: string;
  api: { put: (url: string, body: Record<string, unknown>) => Promise<unknown> };
  onClose: () => void;
  onSaved: () => void;
  canFinishSession?: boolean;
  onFinishSession?: () => void;
}

export function primaryButtonStyle(bg: string, color: string): React.CSSProperties {
  return {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    width: "100%",
    padding: "14px 20px",
    background: bg,
    color,
    border: "none",
    borderRadius: 12,
    fontSize: 15,
    fontWeight: 700,
    cursor: "pointer",
    letterSpacing: "-.01em",
  };
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "var(--bg)",
        zIndex: 1400,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {children}
    </div>
  );
}

export function OverlayHeader({
  block,
  round,
  totalRounds,
  onClose,
}: {
  block: WorkoutBlockSummary;
  round?: number;
  totalRounds?: number;
  onClose: () => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "50px 16px 14px",
        borderBottom: "1px solid var(--line)",
        flexShrink: 0,
      }}
    >
      <button
        onClick={onClose}
        style={{
          width: 30,
          height: 30,
          borderRadius: 7,
          background: "var(--bg-2)",
          border: "1px solid var(--line-2)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--text)",
          cursor: "pointer",
          flexShrink: 0,
        }}
      >
        <Icon name="x" size={14} />
      </button>
      <div style={{ flex: 1 }}>
        <div className="ta-mono" style={{ fontSize: 11, fontWeight: 700, color: "var(--lime)", letterSpacing: ".08em" }}>
          {blockTypeLabel(block.type, block.intervalType)}
          {block.label ? ` · ${block.label}` : ""}
        </div>
        {round !== undefined && totalRounds !== undefined && (
          <div className="ta-mono" style={{ fontSize: 10, color: "var(--text-mute)", marginTop: 2 }}>
            RONDA {round} / {totalRounds}
          </div>
        )}
      </div>
    </div>
  );
}

export function DoneScreen({ onClose }: { onClose: () => void }) {
  const [secondsLeft, setSecondsLeft] = useState(3);

  useEffect(() => {
    const t = setTimeout(onClose, 3000);
    return () => clearTimeout(t);
  }, [onClose]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, padding: 24 }}>
      <div style={{ fontSize: 22, fontWeight: 700 }}>Bloque completado</div>
      <div style={{ color: "var(--text-mute)", fontSize: 13 }}>Cerrando en {secondsLeft} segundos…</div>
      <button
        onClick={onClose}
        style={{
          marginTop: 16,
          padding: "12px 32px",
          background: "var(--lime)",
          border: "none",
          borderRadius: 12,
          fontSize: 15,
          fontWeight: 700,
          color: "var(--text-on-accent)",
          cursor: "pointer",
        }}
      >
        Continuar
      </button>
    </div>
  );
}

export function BlockRunner(props: BlockRunnerProps) {
  const { block } = props;

  if (block.type === "intervals" && block.intervalType !== "amrap") {
    return <IntervalClock {...props} />;
  }

  if (block.type === "intervals" && block.intervalType === "amrap") {
    return (
      <Overlay>
        <AmrapRunner {...props} OverlayHeader={OverlayHeader} DoneScreen={DoneScreen} primaryButtonStyle={primaryButtonStyle} />
      </Overlay>
    );
  }

  return null;
}

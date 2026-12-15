"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui";
import type { OpenSessionConflict } from "@regen/types";

export function OpenSessionModal({
  conflict,
  starting,
  onClose,
  onDiscard,
  onCancel,
}: {
  conflict: OpenSessionConflict;
  starting: boolean;
  onClose: () => void;
  onDiscard: () => void;
  onCancel: () => void;
}) {
  const hasWork = conflict.setsCount > 0;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !starting) onCancel();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel, starting]);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "color-mix(in srgb, var(--bg) 20%, black)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 2000,
        padding: "0 24px",
      }}
      onClick={() => { if (!starting) onCancel(); }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 360,
          background: "var(--bg-1)",
          border: "1px solid var(--line)",
          borderRadius: 16,
          padding: "24px 20px 20px",
        }}
      >
        <div style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-.02em", marginBottom: 8 }}>
          Ya hay un entreno en curso
        </div>
        <p style={{ fontSize: 14, lineHeight: 1.55, color: "var(--text-mute)", margin: "0 0 20px" }}>
          <strong style={{ color: "var(--text)" }}>{conflict.title}</strong>
          {hasWork
            ? ` tiene ${conflict.setsCount}${conflict.targetSetsCount > 0 ? `/${conflict.targetSetsCount}` : ""} series. Cerralo o cancelalo para empezar este.`
            : " sigue abierto y no tiene series. Cancelalo para empezar este."}
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {hasWork && (
            <Button block disabled={starting} onClick={onClose}>
              {starting ? "Cerrando…" : "Cerrar el anterior y empezar"}
            </Button>
          )}
          <Button
            block
            variant={hasWork ? "danger" : "primary"}
            disabled={starting}
            onClick={onDiscard}
          >
            {starting ? "Cancelando…" : "Cancelar el anterior y empezar"}
          </Button>
          <Button variant="secondary" block disabled={starting} onClick={onCancel}>
            Ahora no
          </Button>
        </div>
      </div>
    </div>
  );
}

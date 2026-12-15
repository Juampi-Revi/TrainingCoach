"use client";

import { Button } from "@/components/ui";
import type { CoachNote } from "./_types";

export function CoachNotes({
  noteText,
  setNoteText,
  saving,
  onSave,
  notes,
}: {
  noteText: string;
  setNoteText: (text: string) => void;
  saving: boolean;
  onSave: () => void;
  notes: CoachNote[];
}) {
  return (
    <section className="ficha-notes">
      <div className="ficha-notes-head">
        <div className="ficha-notes-title">Notas</div>
        <div className="ficha-notes-sub">Para no preguntar por WhatsApp.</div>
      </div>
      <textarea
        className="ficha-notes-input"
        value={noteText}
        onChange={(e) => setNoteText(e.target.value)}
        rows={3}
        placeholder="Cómo vino, qué ajustar, qué felicitar…"
      />
      <Button
        size="sm"
        disabled={saving || !noteText.trim()}
        onClick={onSave}
      >
        {saving ? "Guardando…" : "Guardar nota"}
      </Button>
      {notes.length > 0 && (
        <div className="ficha-notes-list">
          {notes.map((n) => (
            <div key={n.id} className="ficha-note">
              <div className="ficha-note-meta">
                {n.coach.name}
                <span> · {n.day}</span>
              </div>
              <div className="ficha-note-text">{n.text}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

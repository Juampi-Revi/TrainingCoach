"use client";

import type { RefObject } from "react";
import { Avatar, Button, Tabs } from "@/components/ui";
import type { Comment } from "@regen/types";

export function SessionComments({
  comments,
  userId,
  tab,
  onTab,
  draft,
  onDraft,
  sending,
  onSend,
  bottomRef,
}: {
  comments: Comment[];
  userId: string | undefined;
  tab: string;
  onTab: (tab: string) => void;
  draft: string;
  onDraft: (text: string) => void;
  sending: boolean;
  onSend: () => void;
  bottomRef: RefObject<HTMLDivElement | null>;
}) {
  return (
    <section className="session-comments">
      <div className="session-comments-head">
        <div className="session-comments-title">Comentarios</div>
        <div className="session-comments-tabs">
          <Tabs variant="pills" tabs={["Sesión", "Ejercicios"]} active={tab} onChange={onTab} />
        </div>
      </div>

      <div className="session-comments-thread">
        {comments.length === 0 ? (
          <div className="session-comments-empty">Todavía no hay comentarios</div>
        ) : (
          comments.map((m) => {
            const isMe = m.author.id === userId;
            return (
              <div key={m.id} className={`session-msg${isMe ? " is-me" : ""}`}>
                <Avatar
                  name={m.author.name ?? m.author.role}
                  size={28}
                  tone={isMe ? "var(--lime)" : "var(--info)"}
                />
                <div className="session-msg-bubble">
                  <div className="session-msg-meta">
                    <span style={{ fontWeight: 600 }}>{isMe ? "Vos" : (m.author.name ?? m.author.role)}</span>
                    {" · "}
                    <span className="ta-mono">
                      {new Date(m.createdAt).toLocaleTimeString("es", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <div className="session-msg-text">{m.text}</div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="session-composer">
        <div className="session-composer-box">
          <textarea
            value={draft}
            onChange={(e) => onDraft(e.target.value)}
            placeholder="Escribí un feedback…"
            rows={2}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) onSend();
            }}
          />
          <div className="session-composer-actions">
            <Button size="sm" icon="send" disabled={sending || !draft.trim()} onClick={onSend}>
              Enviar
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

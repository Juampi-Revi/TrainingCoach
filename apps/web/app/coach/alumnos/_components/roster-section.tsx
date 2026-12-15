"use client";

import type { CoachClientSummary } from "@regen/types";
import { RosterRow } from "./roster-row";

export function RosterSection({
  title,
  clients,
  onOpen,
  onMessage,
}: {
  title: string;
  clients: CoachClientSummary[];
  onOpen: (client: CoachClientSummary) => void;
  onMessage: (client: CoachClientSummary) => void;
}) {
  if (clients.length === 0) return null;
  return (
    <section className="roster-section">
      <div className="roster-section-title">{title}</div>
      <div className="roster-list">
        {clients.map((client, index) => (
          <RosterRow
            key={client.id}
            client={client}
            index={index}
            onOpen={onOpen}
            onMessage={onMessage}
          />
        ))}
      </div>
    </section>
  );
}

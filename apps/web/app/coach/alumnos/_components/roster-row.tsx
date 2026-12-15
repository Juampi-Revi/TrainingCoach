"use client";

import { Avatar, Icon } from "@/components/ui";
import { AVATAR_TONES } from "@/lib/constants";
import type { CoachClientSummary } from "@regen/types";
import { calendarDaysAgo, lastSessionLabel, rosterBucket } from "../_lib/roster";

export function RosterRow({
  client,
  index,
  onOpen,
  onMessage,
}: {
  client: CoachClientSummary;
  index: number;
  onOpen: (client: CoachClientSummary) => void;
  onMessage: (client: CoachClientSummary) => void;
}) {
  const name = client.name ?? client.email;
  const bucket = rosterBucket(client);
  const days = calendarDaysAgo(client.lastSession?.performedAt);
  const plan = client.assignment?.plan?.title;
  const metaClass =
    bucket === "today" ? " is-today" : days === null || (days ?? 0) >= 7 ? " is-cold" : days !== null && days >= 2 ? " is-stale" : "";
  const meta =
    bucket === "noPlan"
      ? "Sin plan"
      : [lastSessionLabel(client), plan].filter(Boolean).join(" · ");

  return (
    <div className="roster-row">
      <button type="button" className="roster-open" onClick={() => onOpen(client)}>
        <Avatar name={name} size={36} tone={AVATAR_TONES[index % AVATAR_TONES.length]} />
        <div className="roster-row-copy">
          <div className="roster-row-name">{name}</div>
          <div className={`roster-row-meta${metaClass}`}>{meta}</div>
        </div>
      </button>
      <button
        type="button"
        className="roster-msg"
        aria-label={`Escribirle a ${name}`}
        onClick={() => onMessage(client)}
      >
        <Icon name="msg" size={16} />
      </button>
    </div>
  );
}

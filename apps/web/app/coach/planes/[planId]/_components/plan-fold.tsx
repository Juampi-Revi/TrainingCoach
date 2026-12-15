"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "@/components/ui";

export function PlanFold({
  summary,
  children,
}: {
  summary: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="plan-fold" data-open={open}>
      <button
        type="button"
        className="plan-fold-toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{summary}</span>
        <Icon name={open ? "chevUp" : "chevD"} size={16} color="var(--text-mute)" />
      </button>
      <div className="plan-fold-body">{children}</div>
    </div>
  );
}

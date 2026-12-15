"use client";

import { Button } from "@/components/ui";

export function WizardFooter({
  canBack,
  canNext,
  nextLabel,
  saving,
  onBack,
  onNext,
}: {
  canBack: boolean;
  canNext: boolean;
  nextLabel: string;
  saving?: boolean;
  onBack: () => void;
  onNext: () => void;
}) {
  return (
    <div className="wizard-footer">
      {canBack ? (
        <Button variant="secondary" onClick={onBack} disabled={saving}>
          Atrás
        </Button>
      ) : null}
      <Button style={{ flex: 1 }} onClick={onNext} disabled={!canNext || saving}>
        {saving ? "Guardando…" : nextLabel}
      </Button>
    </div>
  );
}

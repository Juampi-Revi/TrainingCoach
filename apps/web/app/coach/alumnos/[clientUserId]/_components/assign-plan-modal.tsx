"use client";

import { useRouter } from "next/navigation";
import { useToast } from "@/lib/toast";
import { Button, StateBlock } from "@/components/ui";
import { useAssignPlan } from "../_hooks/use-assign-plan";
import "./_assign-plan.css";

export function AssignPlanModal({
  clientUserId,
  currentPlanId,
  onClose,
  onAssigned,
}: {
  clientUserId: string;
  currentPlanId?: string;
  onClose: () => void;
  onAssigned: (planId: string, planTitle: string, weeksCount: number) => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const { plans, loading, error, savingId, assign } = useAssignPlan(clientUserId);

  async function handleAssign(planId: string, title: string, weeksCount: number) {
    if (planId === currentPlanId) {
      onClose();
      return;
    }
    try {
      await assign(planId);
      onAssigned(planId, title, weeksCount);
      onClose();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "No se pudo asignar");
    }
  }

  return (
    <div className="assign-backdrop" onClick={onClose} role="presentation">
      <div
        className="assign-sheet"
        role="dialog"
        aria-labelledby="assign-plan-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <h1 id="assign-plan-title">¿Qué plan?</h1>
          <p>Un tap y queda asignado desde hoy.</p>
        </div>
        {error && <div className="assign-error">{error}</div>}
        {loading && plans.length === 0 && <StateBlock kind="loading" title="Cargando planes…" />}
        {!loading && plans.length === 0 && !error && (
          <StateBlock kind="empty" title="Todavía no hay planes" body="Creá un plan y volvé a asignarlo acá." />
        )}
        {plans.length > 0 && (
          <div className="assign-plans">
            {plans.map((plan) => (
              <button
                key={plan.id}
                type="button"
                className={`assign-plan${plan.id === currentPlanId ? " is-on" : ""}`}
                disabled={savingId !== null}
                onClick={() => {
                  void handleAssign(plan.id, plan.title, plan.weeksCount);
                }}
              >
                <span className="assign-plan-title">{plan.title}</span>
                <span className="assign-plan-meta">
                  {plan.id === currentPlanId
                    ? "Actual"
                    : savingId === plan.id
                      ? "Asignando…"
                      : `${plan.weeksCount} sem`}
                </span>
              </button>
            ))}
          </div>
        )}
        <div className="assign-actions">
          <Button variant="secondary" onClick={onClose} disabled={savingId !== null} style={{ flex: 1 }}>
            Cancelar
          </Button>
          {plans.length === 0 && !loading && (
            <Button
              style={{ flex: 1 }}
              onClick={() => {
                onClose();
                router.push("/coach/planes");
              }}
            >
              Ir a planes
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

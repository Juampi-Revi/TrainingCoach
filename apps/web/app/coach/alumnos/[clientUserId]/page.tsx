"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import { Button, ConfirmModal, StateBlock } from "@/components/ui";
import { DesktopShell } from "@/components/layout/desktop-shell";
import { useClientDetail } from "./_hooks/use-client-detail";
import { useTabData } from "./_hooks/use-tab-data";
import { useOverviewData } from "./_hooks/use-overview-data";
import { AssignPlanModal } from "./_components/assign-plan-modal";
import { ClientHeader } from "./_components/client-header";
import { DiagnosisHero } from "./_components/diagnosis-hero";
import { HealthTab } from "./_components/health-tab";
import { SessionsList } from "./_components/sessions-list";
import { useSessionsData } from "./_hooks/use-sessions-data";
import { RightSidebar } from "./_components/right-sidebar";
import { CoachNotes } from "./_components/coach-notes";
import "./_components/_ficha.css";

export default function AthleteDetailPage() {
  const { api, user } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const { clientUserId } = useParams<{ clientUserId: string }>();
  const searchParams = useSearchParams();
  const openAssign = searchParams.get("assign") === "1";

  const { client, loading, setClient } = useClientDetail(clientUserId);

  const {
    sessions,
    loading: sessionsLoading,
    loadingMore: sessionsLoadingMore,
    hasMore: sessionsHasMore,
    statusFilter: sessionsStatusFilter,
    setStatusFilter: setSessionsStatusFilter,
    loadMore: loadMoreSessions,
  } = useSessionsData(clientUserId);

  const tabData = useTabData(clientUserId);
  const overview = useOverviewData(clientUserId);

  const [showAssign, setShowAssign] = useState(openAssign);
  const [removingPlan, setRemovingPlan] = useState(false);
  const [unlinking, setUnlinking] = useState(false);
  const [togglingAssistant, setTogglingAssistant] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{ message: string; onConfirm: () => void } | null>(null);

  useEffect(() => {
    overview.load(false);
    void tabData.loadHealthData(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (openAssign) setShowAssign(true);
  }, [openAssign]);

  function closeAssign() {
    setShowAssign(false);
    if (openAssign) router.replace(`/coach/alumnos/${clientUserId}`);
  }

  function askRemovePlan() {
    setConfirmDialog({
      message: "¿Quitar el plan activo de este alumno?",
      onConfirm: async () => {
        setConfirmDialog(null);
        setRemovingPlan(true);
        try {
          await api.patch(`/coach/clients/${clientUserId}`, { planStatus: "finished" });
          setClient((prev) => prev ? { ...prev, assignment: null } : prev);
          toast.success("Plan quitado");
        } catch {
          toast.error("No se pudo quitar el plan");
          setRemovingPlan(false);
        }
      },
    });
  }

  async function handleToggleAssistant(enabled: boolean) {
    setTogglingAssistant(true);
    try {
      await api.patch<{ assistantBeta: boolean }>(`/coach/clients/${clientUserId}/assistant`, { enabled });
      setClient((prev) => prev ? { ...prev, assistantBeta: enabled } : prev);
      toast.success(enabled ? "Asistente activado" : "Asistente desactivado");
    } catch {
      toast.error("No se pudo cambiar el asistente");
    } finally {
      setTogglingAssistant(false);
    }
  }

  function askUnlink() {
    setConfirmDialog({
      message: `¿Desvincular a ${client?.name ?? client?.email}? Perderás acceso a sus datos.`,
      onConfirm: async () => {
        setConfirmDialog(null);
        setUnlinking(true);
        try {
          await api.del(`/coach/clients/${clientUserId}`);
          router.replace("/coach/alumnos");
        } catch {
          setUnlinking(false);
        }
      },
    });
  }

  if (loading) {
    return (
      <DesktopShell active="athletes" coachName={user?.name ?? "Coach"}>
        <StateBlock kind="loading" title="Cargando alumno…" />
      </DesktopShell>
    );
  }

  if (!client) {
    return (
      <DesktopShell active="athletes" coachName={user?.name ?? "Coach"}>
        <StateBlock kind="error" title="Alumno no encontrado" />
      </DesktopShell>
    );
  }

  const name = client.name ?? client.email;

  return (
    <>
      <DesktopShell
        active="athletes"
        title={
          <span style={{ color: "var(--text-mute)", fontWeight: 500 }}>
            Alumnos{" "}
            <span style={{ margin: "0 8px" }}>/</span>
            <span style={{ color: "var(--text)", fontWeight: 700 }}>{name}</span>
          </span>
        }
        subtitle={`${client.email}${client.assignment?.plan ? ` · ${client.assignment.plan.title}` : ""}`}
        coachName={user?.name ?? "Coach"}
        actions={
          <>
            <Button variant="outline" size="sm" icon="chevL" onClick={() => router.push("/coach/alumnos")}>
              Volver
            </Button>
            <Button className="coach-header-action-secondary" variant="outline" size="sm" icon="calendar" onClick={() => setShowAssign(true)}>
              {client.assignment?.plan ? "Cambiar plan" : "Asignar plan"}
            </Button>
            {client.assignment?.plan && (
              <Button className="coach-header-action-secondary" variant="outline" size="sm" icon="edit" onClick={() => router.push(`/coach/planes/${client.assignment!.plan!.id}`)}>
                Ver plan
              </Button>
            )}
          </>
        }
      >
        <div className="coach-pad ficha" style={{ paddingTop: 0 }}>
          <ClientHeader
            client={client}
            onToggleAssistant={(enabled) => { void handleToggleAssistant(enabled); }}
            togglingAssistant={togglingAssistant}
          />
          <DiagnosisHero
            client={client}
            clientUserId={clientUserId}
            week={overview.week}
            onAssignPlan={() => setShowAssign(true)}
          />
          <HealthTab health={tabData.health} healthLoading={tabData.healthLoading} />

          <div className="coach-two-col">
            <div className="ficha-col-sessions">
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>Entrenos</div>
              <SessionsList
                sessions={sessions}
                clientUserId={clientUserId}
                loading={sessionsLoading}
                loadingMore={sessionsLoadingMore}
                hasMore={sessionsHasMore}
                onLoadMore={loadMoreSessions}
                previewCount={3}
                statusFilter={sessionsStatusFilter}
                onStatusFilterChange={setSessionsStatusFilter}
                showStatus
              />
            </div>

            <div className="ficha-col-notes">
              <CoachNotes
                noteText={tabData.noteText}
                setNoteText={tabData.setNoteText}
                saving={tabData.savingNote}
                onSave={() => {
                  void tabData.saveCoachNote();
                }}
                notes={(tabData.health?.coachNotes ?? []).slice(0, 5)}
              />
            </div>
            <div className="ficha-col-side">
              <RightSidebar client={client} />
            </div>
          </div>

          <div className="ficha-more">
            {client.assignment?.plan && (
              <Button variant="outline" size="sm" icon="trash" disabled={removingPlan} onClick={askRemovePlan}>
                {removingPlan ? "Quitando…" : "Quitar plan"}
              </Button>
            )}
            <Button variant="danger" size="sm" icon="x" disabled={unlinking} onClick={askUnlink}>
              {unlinking ? "Desvinculando…" : "Desvincular"}
            </Button>
          </div>
        </div>
      </DesktopShell>

      {showAssign && (
        <AssignPlanModal
          clientUserId={clientUserId}
          currentPlanId={client.assignment?.plan?.id}
          onClose={closeAssign}
          onAssigned={(planId, planTitle, weeksCount) => {
            setClient((prev) => prev ? {
              ...prev,
              assignment: { status: "active", plan: { id: planId, title: planTitle, weeksCount } },
            } : prev);
            toast.success(`Plan "${planTitle}" asignado`);
          }}
        />
      )}
      {confirmDialog && (
        <ConfirmModal
          message={confirmDialog.message}
          onConfirm={confirmDialog.onConfirm}
          onCancel={() => setConfirmDialog(null)}
        />
      )}
    </>
  );
}

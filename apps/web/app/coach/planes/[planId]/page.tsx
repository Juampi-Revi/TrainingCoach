"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import { Button, ConfirmModal, StateBlock } from "@/components/ui";
import { DesktopShell } from "@/components/layout/desktop-shell";
import { UndoRedoButtons } from "@/components/shared/undo-redo-buttons";
import { useUndoHotkeys } from "@/lib/use-undo-hotkeys";
import { TemplatePicker } from "./_components/template-picker";
import { PlanProperties } from "./_components/plan-properties";
import { PlanGrid } from "./_components/plan-grid";
import { PlanWeekList } from "./_components/plan-week-list";
import "./_styles.css";
import { PlanAssignments } from "./_components/plan-assignments";
import { PlanFold } from "./_components/plan-fold";
import { PlanProgressionNoteModal } from "./_components/plan-progression-note-modal";
import type { PlanZoom } from "./_components/plan-zoom-toggle";
import { usePlanEditor } from "./_hooks/use-plan-editor";

export default function PlanDetailPage() {
  const { api, user } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const { planId } = useParams<{ planId: string }>();
  const [zoom, setZoom] = useState<PlanZoom>("detail");
  const [copyingKey, setCopyingKey] = useState<string | null>(null);
  const [activeWeek, setActiveWeek] = useState(0);

  const editor = usePlanEditor(planId);
  const { state } = editor;
  const { plan, loading } = state;

  useUndoHotkeys({
    onUndo: () => { void editor.undo(); },
    onRedo: () => { void editor.redo(); },
    enabled: !loading && !!plan && !editor.historyBusy,
  });

  if (loading) return <DesktopShell active="plans" coachName={user?.name ?? "Coach"}><StateBlock kind="loading" title="Cargando plan…" /></DesktopShell>;
  if (!plan)  return <DesktopShell active="plans" coachName={user?.name ?? "Coach"}><StateBlock kind="error" title="Plan no encontrado" /></DesktopShell>;

  const cols = plan.periodDays ?? 7;

  async function copyAsBase(wi: number, di: number) {
    const cell = state.grid[wi]?.[di];
    if (!cell || copyingKey) return;
    const key = `${wi}-${di}`;
    setCopyingKey(key);
    try {
      const cloned = await api.post<{ id: string }>(`/coach/workouts/${cell.templateId}/duplicate`, {
        title: cell.title,
      });
      await api.put(`/coach/plans/${planId}/cell`, {
        weekNumber: wi + 2,
        sortOrder: di,
        workoutTemplateId: cloned.id,
      });
      toast.success("Copia en la semana siguiente. Podés subir cargas sin tocar esta.");
      setActiveWeek(wi + 1);
      editor.load();
    } catch {
      toast.error("No se pudo copiar a la semana siguiente");
    } finally {
      setCopyingKey(null);
    }
  }

  return (
    <>
      <DesktopShell
        active="plans"
        title={state.planTitle || plan.title}
        subtitle={`${plan.periodDays} días/sem · ${state.planWeeks || plan.weeksCount} semanas · ${plan.assignments?.length ?? 0} alumnos`}
        coachName={user?.name ?? "Coach"}
        actions={
          <>
            <span
              className="ta-mono coach-header-save"
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: ".06em",
                color:
                  state.saveStatus === "error"
                    ? "var(--danger)"
                    : state.saveStatus === "saving"
                      ? "var(--text-mute)"
                      : state.saveStatus === "saved"
                        ? "var(--lime)"
                        : "var(--text-dim)",
              }}
            >
              {state.saveStatus === "saving"
                ? "Guardando…"
                : state.saveStatus === "saved"
                  ? "Guardado ✓"
                  : state.saveStatus === "error"
                    ? "Error al guardar"
                    : "Guardado"}
            </span>
            <span className="coach-header-action-secondary" style={{ display: "flex", gap: 8 }}>
              <UndoRedoButtons
                canUndo={editor.canUndo}
                canRedo={editor.canRedo}
                onUndo={() => void editor.undo()}
                onRedo={() => void editor.redo()}
                busy={editor.historyBusy}
              />
            </span>
            <Button variant="outline" size="sm" icon="chevL" onClick={() => router.push("/coach/planes")}>
              Planes
            </Button>
            <Button className="coach-header-action-secondary" variant="outline" size="sm" icon="eye" onClick={() => router.push(`/coach/planes/${planId}/preview`)}>
              Vista alumno
            </Button>
            <Button className="coach-header-action-secondary" variant="outline" size="sm" icon="repeat" disabled={state.duplicating} onClick={() => editor.handleDuplicate((id) => router.push(`/coach/planes/${id}`))}>
              {state.duplicating ? "Duplicando…" : "Duplicar"}
            </Button>
            <Button
              className="coach-header-action-secondary"
              variant="outline"
              size="sm"
              disabled={state.publishing}
              onClick={editor.togglePublish}
              style={plan.status === "published" ? { color: "var(--lime)", borderColor: "var(--lime)" } : {}}
            >
              {plan.status === "published" ? "✓ Publicado" : "Publicar"}
            </Button>
            <Button
              className="coach-header-action-secondary"
              variant="outline"
              size="sm"
              disabled={state.deleting}
              onClick={() => editor.handleDelete(() => router.replace("/coach/planes"))}
              style={{ color: "var(--danger)", borderColor: "var(--danger)" }}
            >
              {state.deleting ? "Eliminando…" : "Eliminar"}
            </Button>
          </>
        }
      >
        <div className="coach-pad">
          <PlanFold
            summary={`${plan.assignments?.length ?? 0} alumno${(plan.assignments?.length ?? 0) === 1 ? "" : "s"} · ${state.planTitle || plan.title}`}
          >
            <PlanAssignments
              planId={planId}
              assignments={plan.assignments}
              weeksCount={plan.weeksCount}
              periodDays={plan.periodDays}
              onAssignmentsChange={(next) => editor.patch("plan", { ...plan, assignments: next })}
            />

            <PlanProperties
              planStatus={plan.status}
              planTitle={state.planTitle}
              setPlanTitle={(v) => editor.patch("planTitle", v)}
              planGoal={state.planGoal}
              setPlanGoal={(v) => editor.patch("planGoal", v)}
              planNotes={state.planNotes}
              setPlanNotes={(v) => editor.patch("planNotes", v)}
              planWeeks={state.planWeeks}
              setPlanWeeks={(v) => editor.patch("planWeeks", v)}
              onSavePlanField={editor.savePlanField}
            />

            <div className="plan-mobile-tools">
              <Button variant="outline" size="sm" icon="eye" onClick={() => router.push(`/coach/planes/${planId}/preview`)}>
                Vista alumno
              </Button>
              <Button variant="outline" size="sm" icon="repeat" disabled={state.duplicating} onClick={() => editor.handleDuplicate((id) => router.push(`/coach/planes/${id}`))}>
                {state.duplicating ? "Duplicando…" : "Duplicar"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={state.publishing}
                onClick={editor.togglePublish}
                style={plan.status === "published" ? { color: "var(--lime)", borderColor: "var(--lime)" } : {}}
              >
                {plan.status === "published" ? "✓ Publicado" : "Publicar"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={state.deleting}
                onClick={() => editor.handleDelete(() => router.replace("/coach/planes"))}
                style={{ color: "var(--danger)", borderColor: "var(--danger)" }}
              >
                {state.deleting ? "Eliminando…" : "Eliminar"}
              </Button>
            </div>
          </PlanFold>

          <PlanWeekList
            grid={state.grid}
            weekMeta={state.weekMeta}
            activeWeek={activeWeek}
            onActiveWeekChange={setActiveWeek}
            onEmptyCellClick={(wi, di) => editor.patch("picker", { week: wi, day: di })}
            onCellChangeWorkout={(wi, di) => editor.patch("picker", { week: wi, day: di })}
            onCellClear={editor.handleCellClear}
            copyingKey={copyingKey}
            onCopyToNextWeek={copyAsBase}
          />

          <div className="plan-desktop-grid">
            <PlanGrid
              cols={cols}
              weeksCount={plan.weeksCount}
              grid={state.grid}
              weekMeta={state.weekMeta}
              expandedWeek={state.expandedWeek}
              onToggleWeekExpand={(wn) => editor.patch("expandedWeek", state.expandedWeek === wn ? null : wn)}
              onWeekMetaChange={(wn, patch) =>
                editor.patch("weekMeta", {
                  ...state.weekMeta,
                  [wn]: { ...(state.weekMeta[wn] ?? { title: "", notes: "" }), ...patch },
                })
              }
              onWeekMetaBlur={editor.saveWeekMeta}
              cellMenu={state.cellMenu}
              onCellMenuToggle={(coords) =>
                editor.patch("cellMenu", state.cellMenu?.week === coords.week && state.cellMenu.day === coords.day ? null : coords)
              }
              onCellMenuClose={() => editor.patch("cellMenu", null)}
              onEmptyCellClick={(wi, di) => editor.patch("picker", { week: wi, day: di })}
              onCellChangeWorkout={(wi, di) => editor.patch("picker", { week: wi, day: di })}
              onCellEditProgressionNote={editor.handleEditProgressionNote}
              onCellClear={editor.handleCellClear}
              onCopyToNextWeek={copyAsBase}
              onViewWorkout={(templateId) => router.push(`/coach/workouts/${templateId}`)}
              onOpenLibrary={(templateId) =>
                router.push(`/coach/ejercicios?templateId=${encodeURIComponent(templateId)}&context=plan&returnTo=${encodeURIComponent(`/coach/planes/${planId}`)}`)
              }
              onMoveCell={editor.handleMoveCell}
              canPasteWeek={!!state.weekClipboard}
              onCopyWeek={editor.copyWeek}
              onPasteWeek={editor.pasteWeek}
              onClearWeek={editor.clearWeek}
              onDuplicateWeek={editor.duplicateWeek}
              zoom={zoom}
              onZoomChange={setZoom}
              onOpenFullPreview={() => router.push(`/coach/planes/${planId}/preview`)}
            />
          </div>
        </div>
      </DesktopShell>

      {state.picker && (
        <TemplatePicker
          onSelect={editor.handleCellSelect}
          onClose={() => editor.patch("picker", null)}
          onCreateNow={() => {
            const picker = editor.state.picker;
            if (!picker) return;
            router.push(
              `/coach/workouts/nuevo?planId=${encodeURIComponent(planId)}&week=${picker.week + 1}&day=${picker.day}`,
            );
          }}
        />
      )}
      {state.confirmDialog && (
        <ConfirmModal
          message={state.confirmDialog.message}
          onConfirm={state.confirmDialog.onConfirm}
          onCancel={() => editor.patch("confirmDialog", null)}
        />
      )}
      <PlanProgressionNoteModal
        open={!!state.noteEditor}
        workoutTitle={state.noteEditor?.title ?? ""}
        value={state.noteEditor?.value ?? ""}
        saving={state.noteSaving}
        onChange={(val) => editor.patch("noteEditor", state.noteEditor ? { ...state.noteEditor, value: val } : null)}
        onClose={() => {
          if (state.noteSaving) return;
          editor.patch("noteEditor", null);
        }}
        onSave={editor.saveProgressionNote}
      />
    </>
  );
}

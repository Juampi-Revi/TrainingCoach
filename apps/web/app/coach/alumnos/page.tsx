"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import { Button, Icon, StateBlock } from "@/components/ui";
import { DesktopShell } from "@/components/layout/desktop-shell";
import type { CoachClientSummary } from "@regen/types";
import { AddClientModal } from "./_components";
import { RosterSection } from "./_components/roster-section";
import { useRoster } from "./_hooks/use-roster";
import "./_components/_roster.css";

export default function AlumnosPage() {
  const { user } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const roster = useRoster();
  const [showAdd, setShowAdd] = useState(false);

  useEffect(() => {
    if (roster.error) toast.error(roster.error);
  }, [roster.error, toast]);

  function openFicha(client: CoachClientSummary) {
    router.push(`/coach/alumnos/${client.id}`);
  }

  function writeTo(client: CoachClientSummary) {
    router.push(`/coach/mensajes/${client.id}`);
  }

  const { today, missing, noPlan } = roster.groups;
  const subtitle = roster.loading
    ? "Cargando…"
    : `${today.length} hoy · ${missing.length} faltan`;

  return (
    <>
      <DesktopShell
        active="athletes"
        title="Alumnos"
        subtitle={subtitle}
        coachName={user?.name ?? "Coach"}
        actions={
          <Button icon="plus" ariaLabel="Agregar alumno" onClick={() => setShowAdd(true)}>
            <span className="roster-add-label">Agregar alumno</span>
          </Button>
        }
      >
        <div className="coach-pad">
          <div className="roster">
            <label className="roster-search">
              <Icon name="search" size={16} color="var(--text-mute)" />
              <input
                value={roster.search}
                onChange={(e) => roster.setSearch(e.target.value)}
                placeholder="Buscar alumno…"
                autoCapitalize="none"
              />
            </label>

            {!roster.loading && roster.clients.length > 0 && (
              <div className="roster-counts">
                <span className="roster-count is-today"><strong>{today.length}</strong> hoy</span>
                <span className="roster-count is-missing"><strong>{missing.length}</strong> faltan</span>
                <span className="roster-count is-noplan"><strong>{noPlan.length}</strong> sin plan</span>
              </div>
            )}

            {roster.loading ? (
              <StateBlock kind="loading" title="Cargando alumnos…" />
            ) : roster.clients.length === 0 ? (
              <StateBlock kind="empty" title="Sin alumnos" body='Agregá tu primer alumno con "Agregar alumno".' />
            ) : today.length + missing.length + noPlan.length === 0 ? (
              <StateBlock kind="empty" title="Sin resultados" body="Ningún alumno coincide con tu búsqueda." />
            ) : (
              <>
                <RosterSection title={`Faltan · ${missing.length}`} clients={missing} onOpen={openFicha} onMessage={writeTo} />
                <RosterSection title={`Entrenó hoy · ${today.length}`} clients={today} onOpen={openFicha} onMessage={writeTo} />
                <RosterSection title={`Sin plan · ${noPlan.length}`} clients={noPlan} onOpen={openFicha} onMessage={writeTo} />
              </>
            )}
          </div>
        </div>
      </DesktopShell>

      {showAdd && (
        <AddClientModal
          onClose={() => setShowAdd(false)}
          onAdded={(c) => {
            roster.addClient(c);
            setShowAdd(false);
          }}
        />
      )}
    </>
  );
}

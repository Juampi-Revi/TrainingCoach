"use client";

import { Icon } from "@/components/ui";
import type { ProviderConfig } from "../_types";

type Props = {
  googleHealth?: ProviderConfig;
  strava?: ProviderConfig;
  connecting: boolean;
  onConnect: (providerId: string) => void;
};

export function AmazfitGuide({ googleHealth, strava, connecting, onConnect }: Props) {
  const googleReady = googleHealth?.configured === true;
  const stravaReady = strava?.configured === true;
  const googleOn = !!googleHealth?.connection?.isActive;
  const stravaOn = !!strava?.connection?.isActive;

  return (
    <section className="amazfit-guide">
      <div className="amazfit-guide-head">
        <div className="amazfit-guide-icon">
          <Icon name="watch" size={22} color="var(--lime)" />
        </div>
        <div>
          <h2 className="amazfit-guide-title">Amazfit / Zepp</h2>
          <p className="amazfit-guide-copy">
            Zepp no abre un login oficial a terceros. No hay botón “Conectar Amazfit”.
            El reloj entra por Google Health (pasos y sueño en Android) o por Strava (corridas).
          </p>
        </div>
      </div>
      <ol className="amazfit-guide-steps">
        <li>En el celular, Zepp → compartir con Health Connect (Android) o exportar a Strava.</li>
        <li>Acá abajo conectá Google Health y/o Strava. No hace falta usuario ni clave del reloj.</li>
      </ol>
      <div className="amazfit-guide-actions">
        <button
          type="button"
          className="amazfit-guide-btn"
          disabled={connecting || !googleReady || googleOn}
          onClick={() => onConnect("google_health")}
        >
          {googleOn ? "Google Health listo" : "Conectar Google Health"}
        </button>
        <button
          type="button"
          className="amazfit-guide-btn amazfit-guide-btn-ghost"
          disabled={connecting || !stravaReady || stravaOn}
          onClick={() => onConnect("strava")}
        >
          {stravaOn ? "Strava listo" : "Conectar Strava"}
        </button>
      </div>
      {googleHealth && !googleReady && (
        <p className="amazfit-guide-warn">Google Health todavía no está habilitado en el servidor.</p>
      )}
      {strava && !stravaReady && (
        <p className="amazfit-guide-warn">Strava todavía no está habilitado en el servidor.</p>
      )}
    </section>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { Avatar, Icon } from "@/components/ui";
import "./_styles.css";

export default function CuentaPage() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const router = useRouter();

  const name = user?.name ?? user?.email ?? "Usuario";

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <div className="cuenta-page">
      <div className="cuenta-header">
        <div className="cuenta-title">Mi cuenta</div>
        <div className="cuenta-subtitle">Configuración y gestión de perfil</div>
      </div>

      <div className="cuenta-section">
        <div className="profile-banner" onClick={() => router.push("/cuenta/perfil")}>
          <Avatar name={name} src={user?.avatarUrl} size={64} tone="var(--lime)" textColor="var(--text-on-accent)" />
          <div className="profile-info">
            <div className="profile-name">{name}</div>
            <div className="profile-email">{user?.email}</div>
          </div>
        </div>
      </div>

      <div className="cuenta-section">
        <div className="section-label">Cuenta</div>
        <div className="card-cuenta">
          <div className="card-cuenta-row" onClick={() => router.push("/cuenta/perfil")}>
            <div className="card-cuenta-left">
              <Icon name="user" size={20} color="var(--lime)" />
              <span>Editar perfil</span>
            </div>
            <Icon name="chevR" size={18} color="var(--text-dim)" />
          </div>
          <div className="card-cuenta-row" onClick={() => router.push("/cuenta/metas")}>
            <div className="card-cuenta-left">
              <Icon name="target" size={20} color="var(--lime)" />
              <span>Metas</span>
            </div>
            <Icon name="chevR" size={18} color="var(--text-dim)" />
          </div>
          <div className="card-cuenta-row" onClick={() => router.push("/cuenta/wearable")}>
            <div className="card-cuenta-left">
              <Icon name="watch" size={20} color="var(--lime)" />
              <span>Reloj y salud</span>
            </div>
            <Icon name="chevR" size={18} color="var(--text-dim)" />
          </div>
          <div className="card-cuenta-row">
            <div className="card-cuenta-left">
              <Icon name={theme === "dark" ? "sun" : "moon"} size={20} color="var(--lime)" />
              <span>Modo {theme === "dark" ? "oscuro" : "claro"}</span>
            </div>
            <button className={`toggle-tema ${theme}`} onClick={toggle} type="button">
              <span className="toggle-tema-knob" />
            </button>
          </div>
        </div>
      </div>

      <div className="cuenta-section">
        <button onClick={handleLogout} className="logout-button" type="button">
          <Icon name="x" size={18} color="var(--danger)" />
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}

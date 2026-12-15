"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { useToast } from "@/lib/toast";
import { Avatar, Icon } from "@/components/ui";
import { DesktopShell } from "@/components/layout/desktop-shell";
import { CoachNotificationSettingsCard } from "../notificaciones/_components/coach-notification-settings-card";
import { AssistantSettingsCard } from "./_components/assistant-settings-card";
import "./_styles.css";

export default function SettingsPage() {
  const { user, api, refreshUser, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const toast = useToast();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const name = user?.name ?? user?.email ?? "Coach";

  async function handleSaveName() {
    const trimmed = nameDraft.trim();
    if (!trimmed || trimmed === user?.name) {
      setEditingName(false);
      return;
    }
    setSavingName(true);
    try {
      await api.patch("/auth/me", { name: trimmed });
      await refreshUser();
      toast.success("Nombre actualizado");
      setEditingName(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al guardar nombre");
    } finally {
      setSavingName(false);
    }
  }

  async function handleAvatarUpload(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Solo imágenes permitidas");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Imagen demasiado grande (máx 2MB)");
      return;
    }
    setUploadingAvatar(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const { url } = await api.post<{ url: string }>("/auth/avatar", form);
      await api.patch("/auth/me", { avatarUrl: url });
      await refreshUser();
      toast.success("Avatar actualizado");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al subir avatar");
    } finally {
      setUploadingAvatar(false);
    }
  }

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <DesktopShell active="dashboard" coachName={name}>
      <div className="cuenta-page">
        <div className="cuenta-header">
          <div className="cuenta-title">Mi cuenta</div>
          <div className="cuenta-subtitle">Configuración y preferencias del coach</div>
        </div>

        <div className="cuenta-section">
          <div className="profile-banner">
            <button
              className="profile-avatar-btn"
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploadingAvatar}
              title="Cambiar avatar"
            >
              <Avatar
                name={name}
                src={user?.avatarUrl}
                size={64}
                tone="var(--lime)"
                textColor="var(--text-on-accent)"
              />
              <span className="profile-avatar-overlay">
                <Icon name="edit" size={14} color="var(--text)" />
              </span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleAvatarUpload(file);
                e.target.value = "";
              }}
            />
            <div className="profile-info">
              {editingName ? (
                <input
                  autoFocus
                  className="profile-name-input"
                  value={nameDraft}
                  disabled={savingName}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSaveName();
                    if (e.key === "Escape") setEditingName(false);
                  }}
                  onBlur={handleSaveName}
                  placeholder={user?.name ?? "Tu nombre"}
                />
              ) : (
                <div className="profile-name">
                  {name}
                  <button
                    className="profile-name-edit-btn"
                    type="button"
                    onClick={() => {
                      setNameDraft(user?.name ?? "");
                      setEditingName(true);
                    }}
                    title="Editar nombre"
                  >
                    <Icon name="edit" size={13} color="var(--text-dim)" />
                  </button>
                </div>
              )}
              <div className="profile-email">{user?.email}</div>
              <div className="profile-role">Coach · PRO</div>
            </div>
          </div>
        </div>

        <div className="cuenta-section">
          <div className="section-label">Cuenta</div>
          <div className="card-cuenta">
            <div className="card-cuenta-row" onClick={() => router.push("/coach/settings/wearable")}>
              <div className="card-cuenta-left">
                <Icon name="watch" size={20} color="var(--lime)" />
                <span>Reloj y salud</span>
              </div>
              <Icon name="chevR" size={18} color="var(--text-dim)" />
            </div>
            <div className="card-cuenta-row" onClick={() => router.push("/coach/notificaciones")} title="Ver notificaciones">
              <div className="card-cuenta-left">
                <Icon name="bell" size={20} color="var(--lime)" />
                <span>Notificaciones</span>
              </div>
              <Icon name="chevR" size={18} color="var(--text-dim)" />
            </div>
            <div className="card-cuenta-row">
              <div className="card-cuenta-left">
                <Icon name={theme === "dark" ? "sun" : "moon"} size={20} color="var(--lime)" />
                <span>Modo {theme === "dark" ? "oscuro" : "claro"}</span>
              </div>
              <button className={`toggle-tema ${theme}`} onClick={toggle} type="button" title="Cambiar tema">
                <span className="toggle-tema-knob" />
              </button>
            </div>
          </div>
        </div>

        <div className="cuenta-section">
          <div className="section-label">Asistente de nutrición</div>
          <AssistantSettingsCard api={api} />
        </div>

        <div className="cuenta-section">
          <div className="section-label">Alertas</div>
          <CoachNotificationSettingsCard api={api} />
        </div>

        <div className="cuenta-section">
          <button onClick={handleLogout} className="logout-button" title="Cerrar sesión">
            <Icon name="x" size={18} color="var(--danger)" />
            Cerrar sesión
          </button>
        </div>
      </div>
    </DesktopShell>
  );
}

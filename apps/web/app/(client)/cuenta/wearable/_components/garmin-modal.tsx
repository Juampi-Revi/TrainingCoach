"use client";

import { Icon } from "@/components/ui";

interface AlertBannerProps {
  message: string;
  type: "error" | "success";
  onDismiss: () => void;
}

export function AlertBanner({ message, type, onDismiss }: AlertBannerProps) {
  return (
    <div className={`alert alert-${type}`}>
      <Icon name={type === "error" ? "alert" : "check"} size={18} color={type === "error" ? "var(--danger)" : "var(--lime)"} />
      <span>{message}</span>
      <button className="alert-close" onClick={onDismiss}><Icon name="x" size={16} /></button>
    </div>
  );
}

interface InfoCardProps {
  title: string;
  items: string[];
}

export function InfoCard({ title, items }: InfoCardProps) {
  return (
    <div className="info-card">
      <div className="info-icon"><Icon name="info" size={20} color="var(--lime)" /></div>
      <div className="info-content">
        <div className="info-title">{title}</div>
        <ul className="info-list">{items.map((item, i) => <li key={i}>{item}</li>)}</ul>
      </div>
    </div>
  );
}

export function PrivacyNote() {
  return (
    <div className="privacy-note">
      <Icon name="lock" size={16} color="var(--text-mute)" />
      <p>Tus datos de salud son privados y seguros. Solo tú y tu coach pueden verlos (si decides compartirlos). La sincronización se realiza cada 6 horas automáticamente.</p>
    </div>
  );
}
"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { CommandPalette } from "@/components/features/search/command-palette";
import { isHiddenCoachPath } from "@/lib/focus-routes";

export default function CoachLayout({ children }: { children: ReactNode }) {
  const { ready, token, user } = useAuth();
  const router = useRouter();
  const pathname = usePathname() ?? "";

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister())).catch(() => {});
      return;
    }
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!token) { router.replace("/login"); return; }
    if (user && user.role !== "coach" && user.role !== "gym") { router.replace("/semana"); return; }
    if (user && isHiddenCoachPath(pathname)) { router.replace("/coach/alumnos"); }
  }, [ready, token, user, router, pathname]);

  if (!ready) return null;
  if (!token) return null;
  if (user && user.role !== "coach" && user.role !== "gym") return null;

  return (
    <>
      <CommandPalette />
      {children}
    </>
  );
}

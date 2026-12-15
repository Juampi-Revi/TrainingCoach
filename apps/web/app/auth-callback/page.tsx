"use client";

import { useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { homePathForRole, roleFromAccessToken } from "@/lib/home-path";

export default function AuthCallbackPage() {
  const { acceptSession } = useAuth();
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    const params = new URLSearchParams(window.location.search);
    const error = params.get("error");
    const token = params.get("token");
    const refreshToken = params.get("refreshToken");

    if (error) {
      window.location.replace(`/login?error=${encodeURIComponent(error)}`);
      return;
    }

    if (!token) {
      window.location.replace("/login");
      return;
    }

    acceptSession(token, refreshToken);
    window.location.replace(homePathForRole(roleFromAccessToken(token)));
  }, [acceptSession]);

  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--bg)",
        color: "var(--text-mute)",
        fontSize: 14,
      }}
    >
      Entrando…
    </div>
  );
}

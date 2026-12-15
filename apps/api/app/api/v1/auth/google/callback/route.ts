import { NextRequest } from "next/server";
import { withHandler } from "@/lib/api-response";
import { getWebBaseUrl } from "@/lib/public-urls";
import { signToken } from "@/lib/jwt";
import { createRefreshToken } from "@/lib/auth/refresh-token.service";
import { getGoogleLoginConfig } from "@/lib/auth/google-oauth";
import {
  acceptCoachInvite,
  findOrCreateGoogleUser,
  parseGoogleAccessToken,
  parseGoogleProfile,
} from "@/lib/auth/google-login.service";

function loginError(message: string) {
  const url = new URL("/login", getWebBaseUrl());
  url.searchParams.set("error", message);
  return Response.redirect(url.toString());
}

export async function GET(req: NextRequest) {
  return withHandler(async () => {
    const sp = req.nextUrl.searchParams;
    const code = sp.get("code");
    const oauthError = sp.get("error");
    if (oauthError || !code) {
      return loginError(sp.get("error_description") || oauthError || "No se pudo entrar con Google");
    }

    const { clientId, clientSecret, redirectUri, configured } = getGoogleLoginConfig(req);
    if (!configured) return loginError("Google OAuth no configurado");

    let tokenRes: Response;
    try {
      tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          grant_type: "authorization_code",
          redirect_uri: redirectUri,
        }).toString(),
      });
    } catch {
      return loginError("Error conectando con Google");
    }

    const tokenData: unknown = await tokenRes.json().catch(() => null);
    const accessToken = parseGoogleAccessToken(tokenData);
    if (!tokenRes.ok || !accessToken) {
      const detail = typeof tokenData === "object" && tokenData && "error" in tokenData
        ? String((tokenData as { error?: unknown }).error)
        : "";
      console.error("[google] token exchange failed", tokenRes.status, detail, redirectUri);
      if (detail === "redirect_uri_mismatch") return loginError("redirect_uri_mismatch");
      if (detail === "invalid_grant") return loginError("invalid_grant");
      if (detail === "invalid_client") return loginError("invalid_client");
      return loginError("Token inválido de Google");
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const profile = parseGoogleProfile(await userRes.json().catch(() => null));
    if (!userRes.ok || !profile) return loginError("No se pudo obtener perfil de Google");

    let user;
    try {
      user = await findOrCreateGoogleUser(profile);
      await acceptCoachInvite(user.id, user.email, sp.get("state"));
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "unknown";
      console.error("[google] find or create user failed", message);
      return loginError("No se pudo entrar con Google");
    }

    console.info("[google] login ok", user.role);
    const token = signToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      billingStatus: user.billingStatus,
    });
    const refreshTokenResult = await createRefreshToken(user.id);

    const redirectUrl = new URL("/auth-callback", getWebBaseUrl());
    redirectUrl.searchParams.set("token", token);
    redirectUrl.searchParams.set("refreshToken", refreshTokenResult.token);
    redirectUrl.searchParams.set("refreshTokenExpiresAt", refreshTokenResult.expiresAt.toISOString());
    return Response.redirect(redirectUrl.toString());
  });
}

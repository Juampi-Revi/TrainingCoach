import { NextRequest } from "next/server";
import { withHandler } from "@/lib/api-response";
import { getWebBaseUrl } from "@/lib/public-urls";
import { getGoogleLoginConfig, googleLoginAuthorizeUrl } from "@/lib/auth/google-oauth";

export async function GET(req: NextRequest) {
  return withHandler(async () => {
    const config = getGoogleLoginConfig(req);
    if (!config.configured) {
      const login = new URL("/login", getWebBaseUrl());
      login.searchParams.set("error", "Google OAuth no configurado");
      return Response.redirect(login.toString());
    }

    console.info("[google] authorize redirect_uri", config.redirectUri);
    return Response.redirect(googleLoginAuthorizeUrl(req.nextUrl.searchParams.get("invite"), req));
  });
}

import { NextRequest } from "next/server";
import { withHandler } from "@/lib/api-response";
import { getWebBaseUrl } from "@/lib/public-urls";
import { getGoogleLoginConfig, googleLoginAuthorizeUrl } from "@/lib/auth/google-oauth";

export async function GET(req: NextRequest) {
  return withHandler(async () => {
    if (!getGoogleLoginConfig().configured) {
      const login = new URL("/login", getWebBaseUrl());
      login.searchParams.set("error", "Google OAuth no configurado");
      return Response.redirect(login.toString());
    }

    return Response.redirect(googleLoginAuthorizeUrl(req.nextUrl.searchParams.get("invite")));
  });
}

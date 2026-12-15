import { NextRequest } from "next/server";
import { handleHealthOauthCallback } from "@/lib/health/complete-oauth.service";

export async function GET(req: NextRequest) {
  return handleHealthOauthCallback(req, "google_health");
}

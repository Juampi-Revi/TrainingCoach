import { NextRequest, NextResponse } from "next/server";
import { completeHealthOauth, oauthFailedQuery } from "@/lib/health/complete-oauth.service";
import { getWebBaseUrl } from "@/lib/public-urls";

function wearableRedirect(query: string) {
  return NextResponse.redirect(`${getWebBaseUrl()}/cuenta/wearable?${query}`);
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = await completeHealthOauth(
      "google_health",
      searchParams.get("code"),
      searchParams.get("state"),
      searchParams.get("error"),
    );
    return wearableRedirect(query);
  } catch (err) {
    console.error("[Google Health OAuth Error]", err);
    return wearableRedirect(oauthFailedQuery("google_health"));
  }
}

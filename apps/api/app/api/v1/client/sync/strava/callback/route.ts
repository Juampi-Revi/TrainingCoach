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
      "strava",
      searchParams.get("code"),
      searchParams.get("state"),
      searchParams.get("error"),
    );
    return wearableRedirect(query);
  } catch (err) {
    console.error("[Strava OAuth Error]", err);
    return wearableRedirect(oauthFailedQuery("strava"));
  }
}

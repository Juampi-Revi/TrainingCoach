import { getApiBaseUrl } from "@/lib/public-urls";

export function getGoogleLoginConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
  const redirectUri = `${getApiBaseUrl()}/api/v1/auth/google/callback`;
  return {
    clientId,
    clientSecret,
    redirectUri,
    configured: Boolean(clientId && clientSecret),
  };
}

export function googleLoginAuthorizeUrl(inviteToken?: string | null) {
  const { clientId, redirectUri } = getGoogleLoginConfig();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("prompt", "select_account");
  if (inviteToken?.trim()) url.searchParams.set("state", inviteToken.trim());
  return url.toString();
}

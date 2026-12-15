import { getApiBaseUrl } from "@/lib/public-urls";

function clean(value?: string | null) {
  return value?.trim() || "";
}

export function getGoogleLoginConfig(req?: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
  const explicitRedirect = clean(process.env.GOOGLE_REDIRECT_URI);
  const redirectUri = explicitRedirect || `${getApiBaseUrl(req)}/api/v1/auth/google/callback`;
  return {
    clientId,
    clientSecret,
    redirectUri,
    configured: Boolean(clientId && clientSecret),
  };
}

export function googleLoginAuthorizeUrl(inviteToken?: string | null, req?: Request) {
  const { clientId, redirectUri } = getGoogleLoginConfig(req);
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("prompt", "select_account");
  if (inviteToken?.trim()) url.searchParams.set("state", inviteToken.trim());
  return url.toString();
}

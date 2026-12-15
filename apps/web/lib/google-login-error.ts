export function googleLoginErrorMessage(raw: string) {
  const value = raw.trim().toLowerCase();
  if (value === "access_denied") return "Cancelaste el ingreso con Google.";
  if (value.includes("no configurado")) return "Google todavía no está configurado. Falta GOOGLE_CLIENT_ID y SECRET en la API.";
  if (value.includes("redirect_uri")) {
    return "Google rechazó la URL de retorno. En Google Cloud, Authorized redirect URIs tiene que ser exactamente https://TU-API/api/v1/auth/google/callback";
  }
  if (value.includes("invalid_grant")) {
    return "Google no aceptó el retorno. Revisá API_BASE_URL / GOOGLE_REDIRECT_URI y que coincidan con Google Cloud.";
  }
  if (value.includes("invalid_client")) return "El Client ID o el Secret de Google no coinciden.";
  if (value.includes("token inválido") || value.includes("token invalido")) return "Google no pudo completar el ingreso. Probá de nuevo.";
  if (value.includes("perfil")) return "No pudimos leer tu cuenta de Google.";
  if (value.includes("conectando")) return "No pudimos conectar con Google.";
  return "No se pudo entrar con Google. Probá de nuevo.";
}

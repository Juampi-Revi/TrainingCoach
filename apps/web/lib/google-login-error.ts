export function googleLoginErrorMessage(raw: string) {
  const value = raw.trim().toLowerCase();
  if (value === "access_denied") return "Cancelaste el ingreso con Google.";
  if (value.includes("no configurado")) return "Google todavía no está configurado.";
  if (value.includes("token inválido") || value.includes("token invalido")) return "Google no pudo completar el ingreso. Probá de nuevo.";
  if (value.includes("perfil")) return "No pudimos leer tu cuenta de Google.";
  if (value.includes("conectando")) return "No pudimos conectar con Google.";
  return "No se pudo entrar con Google. Probá de nuevo.";
}

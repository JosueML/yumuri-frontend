/**
 * Ruta interna a la que volver tras el login. Solo se aceptan rutas relativas
 * del propio sitio, para no convertir el login en una redirección abierta.
 */
export function destinoSeguro(valor: unknown): string {
  if (typeof valor !== "string") return "/";
  const destino = valor.trim();
  if (!destino.startsWith("/") || destino.startsWith("//") || destino.startsWith("/\\")) {
    return "/";
  }
  if (destino.startsWith("/login") || destino.startsWith("/sesion-expirada")) return "/";
  return destino;
}

import "server-only";

/** URL base de la API sin barra final. */
export function apiUrl(): string {
  const url = process.env.API_URL?.trim() || "http://localhost:3000";
  return url.replace(/\/+$/, "");
}

/** Si se reenvía a la API la IP del cliente (ver `.env.example`). */
export function forwardClientIp(): boolean {
  return ["1", "true", "si", "sí", "yes"].includes(
    (process.env.FORWARD_CLIENT_IP ?? "").trim().toLowerCase(),
  );
}

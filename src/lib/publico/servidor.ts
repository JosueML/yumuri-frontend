import "server-only";
import { cache } from "react";
import { ApiError, ApiNoDisponibleError, type CuerpoError } from "../api/errores";
import type { ClienteApi } from "../api/cliente";
import { publicoApi } from "../api/endpoints";
import type { ConfiguracionPublica } from "../api/tipos";
import type { Resultado } from "../resultado";
import { clientePublico } from "../sesion";

/**
 * Llamada a un endpoint público (sin token) desde el servidor de Next. La IP
 * del visitante se reenvía para que los límites por IP de la API se apliquen
 * a cada persona y no al servidor de Next.
 */
export async function ejecutarPublico<T>(llamada: (c: ClienteApi) => Promise<T>): Promise<Resultado<T>> {
  try {
    return { ok: true, datos: await llamada(await clientePublico()) };
  } catch (error) {
    if (error instanceof ApiError) {
      return {
        ok: false,
        status: error.status,
        mensaje: error.message,
        mensajes: error.mensajes,
        cuerpo: (error.cuerpo as CuerpoError | null) ?? null,
      };
    }
    if (error instanceof ApiNoDisponibleError) {
      return { ok: false, status: 0, mensaje: error.message, mensajes: [error.message], cuerpo: null };
    }
    throw error;
  }
}

/** La configuración cambia solo al reiniciar la API: se guarda un minuto para no gastar el límite de consultas. */
const VIGENCIA_MS = 60_000;
let guardada: { valor: ConfiguracionPublica; hasta: number } | null = null;

/**
 * Configuración pública del campamento (nombre, contacto y qué está activo),
 * una vez por petición. Null si la API no la ofrece o no responde.
 */
export const configuracionPublica = cache(async (): Promise<ConfiguracionPublica | null> => {
  if (guardada && guardada.hasta > Date.now()) return guardada.valor;
  const r = await ejecutarPublico(publicoApi.configuracion);
  if (!r.ok) return guardada?.valor ?? null;
  guardada = { valor: r.datos, hasta: Date.now() + VIGENCIA_MS };
  return r.datos;
});

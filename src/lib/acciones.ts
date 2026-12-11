import "server-only";
import { notFound, redirect } from "next/navigation";
import type { ClienteApi } from "./api/cliente";
import { ApiError, ApiNoDisponibleError, type CuerpoError } from "./api/errores";
import { borrarToken, clienteApi, RUTA_SESION_EXPIRADA } from "./sesion";
import type { Resultado } from "./resultado";

/**
 * Ejecuta una llamada a la API desde una server action y devuelve un resultado
 * serializable para el cliente. Un 401 cierra la sesión y lleva al login.
 */
export async function ejecutar<T>(
  llamada: (cliente: ClienteApi) => Promise<T>,
): Promise<Resultado<T>> {
  try {
    return { ok: true, datos: await llamada(await clienteApi()) };
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) {
        await borrarToken();
        redirect("/login?motivo=expirada");
      }
      return {
        ok: false,
        status: error.status,
        mensaje: error.message,
        mensajes: error.mensajes,
        cuerpo: (error.cuerpo as CuerpoError | null) ?? null,
      };
    }
    if (error instanceof ApiNoDisponibleError) {
      return {
        ok: false,
        status: 0,
        mensaje: error.message,
        mensajes: [error.message],
        cuerpo: null,
      };
    }
    throw error;
  }
}

/**
 * Carga datos en un Server Component: 401 lleva al login, 403 a la página
 * de acceso denegado y 404 a la de no encontrado. El resto se propaga a error.tsx.
 */
export async function cargar<T>(
  llamada: (cliente: ClienteApi) => Promise<T>,
): Promise<T> {
  try {
    return await llamada(await clienteApi());
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect(RUTA_SESION_EXPIRADA);
      if (error.status === 403) redirect("/403");
      if (error.status === 404) notFound();
    }
    throw error;
  }
}

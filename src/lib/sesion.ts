import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { crearCliente, type ClienteApi } from "./api/cliente";
import { authApi } from "./api/endpoints";
import { ApiError } from "./api/errores";
import type { Rol, Usuario } from "./api/tipos";
import { apiUrl, forwardClientIp } from "./env";
import { ipDesdeCabeceras } from "./ip-cliente";

export const COOKIE_SESION = "yumuri_sesion";
/** El token de la API caduca a las 8 horas; la cookie dura lo mismo. */
const DURACION_SESION_S = 8 * 60 * 60;

/** Ruta que borra la cookie y lleva al login cuando la API responde 401. */
export const RUTA_SESION_EXPIRADA = "/sesion-expirada";

export async function leerToken(): Promise<string | null> {
  return (await cookies()).get(COOKIE_SESION)?.value ?? null;
}

/** Solo en server actions y route handlers (los Server Components no pueden escribir cookies). */
export async function guardarToken(token: string): Promise<void> {
  (await cookies()).set(COOKIE_SESION, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_SESION_S,
  });
}

export async function borrarToken(): Promise<void> {
  (await cookies()).delete(COOKIE_SESION);
}

async function ipCliente(): Promise<string | null> {
  if (!forwardClientIp()) return null;
  return ipDesdeCabeceras(await headers());
}

/** Cliente de la API sin sesión (login). */
export async function clientePublico(): Promise<ClienteApi> {
  return crearCliente({ baseUrl: apiUrl(), ipCliente: await ipCliente() });
}

/** Cliente de la API con el token de la sesión actual. */
export async function clienteApi(): Promise<ClienteApi> {
  return crearCliente({
    baseUrl: apiUrl(),
    token: await leerToken(),
    ipCliente: await ipCliente(),
  });
}

/**
 * Usuario de la sesión, leído de la API (`GET /auth/me`) una vez por petición.
 * El rol se consulta siempre a la API: un cambio de rol aplica de inmediato.
 * Sin sesión o con el token caducado, lleva al login.
 */
export const usuarioActual = cache(async (): Promise<Usuario> => {
  const token = await leerToken();
  if (!token) redirect("/login");
  try {
    return await authApi.yo(await clienteApi());
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect(RUTA_SESION_EXPIRADA);
    }
    throw error;
  }
});

/** Exige uno de los roles indicados; si no, muestra la página 403. */
export async function exigirRol(roles: readonly Rol[]): Promise<Usuario> {
  const usuario = await usuarioActual();
  if (!roles.includes(usuario.rol)) redirect("/403");
  return usuario;
}

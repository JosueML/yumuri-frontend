"use server";

import { redirect } from "next/navigation";
import { borrarToken } from "@/lib/sesion";

/** Cierra la sesión: borra la cookie (el JWT no se puede revocar en la API) y vuelve al login. */
export async function cerrarSesion(): Promise<void> {
  await borrarToken();
  redirect("/login?motivo=salida");
}

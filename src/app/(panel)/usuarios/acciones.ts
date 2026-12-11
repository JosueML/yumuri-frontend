"use server";

import { revalidatePath } from "next/cache";
import { ejecutar } from "@/lib/acciones";
import { usuariosApi } from "@/lib/api/endpoints";
import type { Usuario } from "@/lib/api/tipos";
import { PERMISOS } from "@/lib/permisos";
import type { Resultado } from "@/lib/resultado";
import { exigirRol } from "@/lib/sesion";
import { cambiosUsuario, datosUsuario, validarUsuario, type ValoresUsuario } from "@/lib/usuarios/formulario";

function fallo(mensajes: string[]): Extract<Resultado, { ok: false }> {
  return { ok: false, status: 400, mensaje: mensajes[0], mensajes, cuerpo: null };
}

/** Crea (sin id) o actualiza un usuario. Los mensajes de la API (email repetido, último admin) se muestran tal cual. */
export async function guardarUsuario(id: number | null, valores: ValoresUsuario): Promise<Resultado<Usuario>> {
  await exigirRol(PERMISOS.gestionarUsuarios);
  const errores = Object.values(validarUsuario(valores, !!id)).filter((m): m is string => !!m);
  if (errores.length > 0) return fallo(errores);

  let resultado: Resultado<Usuario>;
  if (id) {
    const actual = await ejecutar((c) => usuariosApi.obtener(c, id));
    if (!actual.ok) return actual;
    const cambios = cambiosUsuario(actual.datos, valores);
    if (Object.keys(cambios).length === 0) return fallo(["No hay cambios que guardar."]);
    resultado = await ejecutar((c) => usuariosApi.actualizar(c, id, cambios));
  } else {
    resultado = await ejecutar((c) => usuariosApi.crear(c, datosUsuario(valores)));
  }
  if (resultado.ok) {
    revalidatePath("/usuarios");
    revalidatePath(`/usuarios/${resultado.datos.id}`);
  }
  return resultado;
}

export async function eliminarUsuario(id: number): Promise<Resultado<{ deleted: boolean }>> {
  await exigirRol(PERMISOS.gestionarUsuarios);
  const resultado = await ejecutar((c) => usuariosApi.eliminar(c, id));
  if (resultado.ok) revalidatePath("/usuarios");
  return resultado;
}

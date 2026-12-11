import { z } from "zod";
import type { DatosUsuario } from "../api/endpoints";
import type { Rol, Usuario } from "../api/tipos";
import { errorPassword } from "../validacion/password";

/** Formulario de usuario: al crear la contraseña es obligatoria; al editar, opcional. */
export interface ValoresUsuario {
  email: string;
  nombre: string;
  rol: Rol | "";
  password: string;
  confirmacion: string;
}

export type ErroresUsuario = Partial<Record<keyof ValoresUsuario, string>>;

export const USUARIO_VACIO: ValoresUsuario = { email: "", nombre: "", rol: "", password: "", confirmacion: "" };

export function valoresDesdeUsuario(u: Usuario): ValoresUsuario {
  return { email: u.email, nombre: u.nombre ?? "", rol: u.rol, password: "", confirmacion: "" };
}

const email = z.string().trim().min(1, "Escribe el email.").pipe(z.email("Escribe un email válido."));

export function validarUsuario(v: ValoresUsuario, editando: boolean): ErroresUsuario {
  const errores: ErroresUsuario = {};
  const resultadoEmail = email.safeParse(v.email);
  if (!resultadoEmail.success) errores.email = resultadoEmail.error.issues[0].message;
  if (!v.rol) errores.rol = "Elige el rol.";
  if (v.nombre.trim().length > 120) errores.nombre = "El nombre es demasiado largo.";
  if (!editando || v.password) {
    const error = v.password ? errorPassword(v.password) : "Escribe una contraseña.";
    if (error) errores.password = error.endsWith(".") ? error : `${error}.`;
    else if (v.confirmacion !== v.password) errores.confirmacion = "Las contraseñas no coinciden.";
  }
  return errores;
}

export function datosUsuario(v: ValoresUsuario): DatosUsuario {
  const nombre = v.nombre.trim();
  return {
    email: v.email.trim().toLowerCase(),
    password: v.password,
    rol: v.rol as Rol,
    ...(nombre ? { nombre } : {}),
  };
}

/**
 * Solo lo que cambia. El nombre no se puede vaciar en la API (debe tener
 * texto si se envía), así que borrarlo no se envía.
 */
export function cambiosUsuario(original: Usuario, v: ValoresUsuario): Partial<DatosUsuario> {
  const cambios: Partial<DatosUsuario> = {};
  const correo = v.email.trim().toLowerCase();
  const nombre = v.nombre.trim();
  if (correo !== original.email) cambios.email = correo;
  if (nombre && nombre !== (original.nombre ?? "")) cambios.nombre = nombre;
  if (v.rol && v.rol !== original.rol) cambios.rol = v.rol;
  if (v.password) cambios.password = v.password;
  return cambios;
}

import { z } from "zod";
import type { DatosComida, DatosHabitacion } from "../api/endpoints";
import type { Comida, Habitacion, TipoMenu } from "../api/tipos";

/**
 * Formularios de comidas y habitaciones. Los valores llegan como texto (tal
 * como están en los campos) y se validan con las mismas reglas que la API.
 */

export interface ValoresComida {
  tipoMenu: TipoMenu | "";
  nombre: string;
  descripcion: string;
  precio: string;
  activo: boolean;
}

export interface ValoresHabitacion {
  nombre: string;
  capacidadMax: string;
  aireAcondicionado: boolean;
  descripcion: string;
  precio: string;
  activo: boolean;
}

export type ErroresCampos<V> = Partial<Record<keyof V, string>>;

export const COMIDA_VACIA: ValoresComida = {
  tipoMenu: "",
  nombre: "",
  descripcion: "",
  precio: "",
  activo: true,
};

export const HABITACION_VACIA: ValoresHabitacion = {
  nombre: "",
  capacidadMax: "",
  aireAcondicionado: false,
  descripcion: "",
  precio: "",
  activo: true,
};

export function valoresDesdeComida(c: Comida): ValoresComida {
  return {
    tipoMenu: c.tipoMenu,
    nombre: c.nombre,
    descripcion: c.descripcion ?? "",
    precio: String(c.precioActual),
    activo: c.activo,
  };
}

export function valoresDesdeHabitacion(h: Habitacion): ValoresHabitacion {
  return {
    nombre: h.nombre,
    capacidadMax: String(h.capacidadMax),
    aireAcondicionado: h.aireAcondicionado,
    descripcion: h.descripcion ?? "",
    precio: String(h.precioActual),
    activo: h.activo,
  };
}

/**
 * Convierte el precio escrito ("5", "5.5", "5,50", "$ 1,250.00" no) a número.
 * Acepta coma o punto decimal; como máximo 2 decimales y no negativo.
 */
export function leerPrecio(texto: string): number | null {
  const limpio = texto.trim().replace(/^\$\s*/, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) return null;
  const valor = Number(limpio);
  return Number.isFinite(valor) ? valor : null;
}

const precio = z
  .string()
  .trim()
  .min(1, "Indica el precio.")
  .refine((t) => leerPrecio(t) !== null, "Escribe un importe válido, sin negativos y con como máximo 2 decimales (p. ej. 12.50).");

const nombre = z.string().trim().min(1, "Escribe el nombre.").max(120, "El nombre es demasiado largo.");
const descripcion = z.string().trim().max(500, "La descripción es demasiado larga.");

const esquemaComida = z.object({
  tipoMenu: z.enum(["D", "M", "C"], { error: "Elige el tipo de menú." }),
  nombre,
  descripcion,
  precio,
  activo: z.boolean(),
});

const esquemaHabitacion = z.object({
  nombre,
  capacidadMax: z
    .string()
    .trim()
    .min(1, "Indica la capacidad.")
    .refine((t) => /^\d+$/.test(t) && Number(t) >= 1, "La capacidad debe ser un número entero mayor que 0."),
  aireAcondicionado: z.boolean(),
  descripcion,
  precio,
  activo: z.boolean(),
});

function errores<V>(resultado: z.ZodSafeParseResult<unknown>): ErroresCampos<V> {
  if (resultado.success) return {};
  const salida: ErroresCampos<V> = {};
  for (const issue of resultado.error.issues) {
    const campo = issue.path[0] as keyof V;
    salida[campo] ??= issue.message;
  }
  return salida;
}

export function validarComida(v: ValoresComida): ErroresCampos<ValoresComida> {
  return errores<ValoresComida>(esquemaComida.safeParse(v));
}

export function validarHabitacion(v: ValoresHabitacion): ErroresCampos<ValoresHabitacion> {
  return errores<ValoresHabitacion>(esquemaHabitacion.safeParse(v));
}

export function datosComida(v: ValoresComida): DatosComida {
  const desc = v.descripcion.trim();
  return {
    tipoMenu: v.tipoMenu as TipoMenu,
    nombre: v.nombre.trim(),
    ...(desc ? { descripcion: desc } : {}),
    precioActual: leerPrecio(v.precio)!,
    activo: v.activo,
  };
}

export function datosHabitacion(v: ValoresHabitacion): DatosHabitacion {
  const desc = v.descripcion.trim();
  return {
    nombre: v.nombre.trim(),
    capacidadMax: Number(v.capacidadMax.trim()),
    aireAcondicionado: v.aireAcondicionado,
    ...(desc ? { descripcion: desc } : {}),
    precioActual: leerPrecio(v.precio)!,
    activo: v.activo,
  };
}

/**
 * Solo los campos que cambian respecto al original, para que el PATCH (y el
 * historial) recojan únicamente lo que se tocó. Vaciar la descripción se
 * envía como cadena vacía.
 */
export function cambiosComida(original: Comida, v: ValoresComida): Partial<DatosComida> {
  const d = datosComida(v);
  const cambios: Partial<DatosComida> = {};
  if (d.tipoMenu !== original.tipoMenu) cambios.tipoMenu = d.tipoMenu;
  if (d.nombre !== original.nombre) cambios.nombre = d.nombre;
  if ((d.descripcion ?? "") !== (original.descripcion ?? "")) cambios.descripcion = d.descripcion ?? "";
  if (d.precioActual !== original.precioActual) cambios.precioActual = d.precioActual;
  if (d.activo !== original.activo) cambios.activo = d.activo;
  return cambios;
}

export function cambiosHabitacion(original: Habitacion, v: ValoresHabitacion): Partial<DatosHabitacion> {
  const d = datosHabitacion(v);
  const cambios: Partial<DatosHabitacion> = {};
  if (d.nombre !== original.nombre) cambios.nombre = d.nombre;
  if (d.capacidadMax !== original.capacidadMax) cambios.capacidadMax = d.capacidadMax;
  if (d.aireAcondicionado !== original.aireAcondicionado) cambios.aireAcondicionado = d.aireAcondicionado;
  if ((d.descripcion ?? "") !== (original.descripcion ?? "")) cambios.descripcion = d.descripcion ?? "";
  if (d.precioActual !== original.precioActual) cambios.precioActual = d.precioActual;
  if (d.activo !== original.activo) cambios.activo = d.activo;
  return cambios;
}

/** Código visible de una comida: D1, M2, C3… */
export function codigoComida(c: Pick<Comida, "tipoMenu" | "numeroItem">): string {
  return `${c.tipoMenu}${c.numeroItem}`;
}

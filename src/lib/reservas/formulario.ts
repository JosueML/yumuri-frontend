import { z } from "zod";
import type { Comida, DatosReserva, Reserva } from "../api/tipos";
import { esDiaValido } from "../fechas";
import { asignacionesDesdePlan, planDesdeReserva, validarPlan, type PlanComidas } from "./plan-comidas";

export const PERSONAS_MIN = 80;

/** Valores del formulario de reserva (todo texto, como llega de los controles). */
export interface ValoresReserva {
  nombreIglesia: string;
  nombreContacto: string;
  telefonoContacto: string;
  emailContacto: string;
  fechaInicio: string;
  fechaFin: string;
  cantPersonas: string;
  observaciones: string;
  habitacionesIds: number[];
  plan: PlanComidas;
}

export const VALORES_VACIOS: ValoresReserva = {
  nombreIglesia: "",
  nombreContacto: "",
  telefonoContacto: "",
  emailContacto: "",
  fechaInicio: "",
  fechaFin: "",
  cantPersonas: String(PERSONAS_MIN),
  observaciones: "",
  habitacionesIds: [],
  plan: {},
};

export function valoresDesdeReserva(r: Reserva): ValoresReserva {
  return {
    nombreIglesia: r.nombreIglesia,
    nombreContacto: r.nombreContacto,
    telefonoContacto: r.telefonoContacto,
    emailContacto: r.emailContacto ?? "",
    fechaInicio: r.fechaInicio.slice(0, 10),
    fechaFin: r.fechaFin.slice(0, 10),
    cantPersonas: String(r.cantPersonas),
    observaciones: r.observaciones ?? "",
    habitacionesIds: r.habitaciones.map((h) => h.habitacionId),
    plan: planDesdeReserva(r.comidas),
  };
}

const texto = (mensaje: string) => z.string().trim().min(1, mensaje);

const esquemaDatos = z.object({
  nombreIglesia: texto("Escribe el nombre de la iglesia"),
  nombreContacto: texto("Escribe el nombre del contacto"),
  telefonoContacto: texto("Escribe un teléfono de contacto"),
  emailContacto: z
    .string()
    .trim()
    .refine((v) => v === "" || z.email().safeParse(v).success, "El email no es válido"),
  fechaInicio: z.string().refine(esDiaValido, "Elige la fecha de entrada"),
  fechaFin: z.string().refine(esDiaValido, "Elige la fecha de salida"),
  cantPersonas: z
    .string()
    .trim()
    .refine((v) => /^\d+$/.test(v), "Escribe un número entero de personas"),
  observaciones: z.string(),
});

export interface ContextoValidacion {
  hoy: string;
  comidas: Pick<Comida, "id" | "tipoMenu" | "nombre" | "activo">[];
  /** Al editar: la entrada original (puede estar en el pasado si no cambia). */
  fechaInicioOriginal?: string;
  /** Al editar: el plan que ya tenía la reserva (se conserva aunque haya comidas inactivas). */
  planOriginal?: PlanComidas;
  /** Mínimo de personas; por defecto, PERSONAS_MIN (en el público lo dice la configuración). */
  personasMinimas?: number;
  /** Máximo de personas por reserva, o null/undefined si no hay límite. */
  personasMaximas?: number | null;
}

export interface ResultadoValidacion {
  erroresCampo: Partial<Record<keyof ValoresReserva, string>>;
  erroresPlan: string[];
}

export function validarReserva(v: ValoresReserva, ctx: ContextoValidacion): ResultadoValidacion {
  const erroresCampo: ResultadoValidacion["erroresCampo"] = {};
  const r = esquemaDatos.safeParse(v);
  if (!r.success) {
    for (const issue of r.error.issues) {
      const campo = issue.path[0] as keyof ValoresReserva;
      erroresCampo[campo] ??= issue.message;
    }
  }
  if (!erroresCampo.cantPersonas) {
    const personas = Number(v.cantPersonas.trim());
    const minimo = ctx.personasMinimas ?? PERSONAS_MIN;
    if (personas < minimo) erroresCampo.cantPersonas = `El mínimo es de ${minimo} personas`;
    else if (ctx.personasMaximas && personas > ctx.personasMaximas) {
      erroresCampo.cantPersonas = `El máximo es de ${ctx.personasMaximas} personas por reserva`;
    }
  }
  if (!erroresCampo.fechaInicio && !erroresCampo.fechaFin) {
    if (v.fechaFin <= v.fechaInicio) {
      erroresCampo.fechaFin = "La salida debe ser posterior a la entrada";
    }
  }
  const inicioCambia = v.fechaInicio !== ctx.fechaInicioOriginal;
  if (!erroresCampo.fechaInicio && inicioCambia && v.fechaInicio < ctx.hoy) {
    erroresCampo.fechaInicio = "No se pueden reservar fechas pasadas";
  }
  const erroresPlan = validarPlan(v.plan, v.fechaInicio, v.fechaFin, ctx.comidas, ctx.planOriginal);
  return { erroresCampo, erroresPlan };
}

export function esValida(r: ResultadoValidacion): boolean {
  return Object.keys(r.erroresCampo).length === 0 && r.erroresPlan.length === 0;
}

/** Cuerpo para POST/PATCH /reservaciones. Al editar, vacío borra email y observaciones (null). */
export function datosParaApi(v: ValoresReserva, editando: boolean): DatosReserva {
  const opcional = (valor: string) => {
    const limpio = valor.trim();
    if (limpio) return limpio;
    return editando ? null : undefined;
  };
  return {
    nombreIglesia: v.nombreIglesia.trim(),
    nombreContacto: v.nombreContacto.trim(),
    telefonoContacto: v.telefonoContacto.trim(),
    emailContacto: opcional(v.emailContacto),
    fechaInicio: v.fechaInicio,
    fechaFin: v.fechaFin,
    cantPersonas: Number(v.cantPersonas),
    observaciones: opcional(v.observaciones),
    habitacionesIds: [...new Set(v.habitacionesIds)],
    comidasAsignadas: asignacionesDesdePlan(v.plan),
  };
}

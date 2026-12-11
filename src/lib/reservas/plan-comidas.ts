import type { Comida, ComidaAsignada, ReservaComida, TipoMenu } from "../api/tipos";
import { diasEntre, esDiaValido } from "../fechas";

/**
 * Plan de comidas de una reserva: qué comida se sirve cada día en cada turno.
 * Un turno es tipo de menú + orden en el día (`ordenDia`); la API no admite
 * dos comidas en el mismo turno y exige fechas entre la entrada y la salida,
 * ambas incluidas.
 */

export interface Turno {
  tipoMenu: TipoMenu;
  ordenDia: number;
  nombre: string;
}

export const NOMBRE_TIPO_MENU: Record<TipoMenu, string> = {
  D: "Desayuno",
  M: "Merienda",
  C: "Comida",
};

/** Turnos habituales del campamento, en orden del día. */
export const TURNOS: Turno[] = [
  { tipoMenu: "D", ordenDia: 1, nombre: "Desayuno" },
  { tipoMenu: "M", ordenDia: 2, nombre: "Merienda de la mañana" },
  { tipoMenu: "C", ordenDia: 3, nombre: "Almuerzo" },
  { tipoMenu: "M", ordenDia: 4, nombre: "Merienda de la tarde" },
  { tipoMenu: "C", ordenDia: 5, nombre: "Cena" },
];

/** Asignaciones del plan, indexadas por `fecha|tipo|orden`. */
export type PlanComidas = Record<string, number>;

export function claveTurno(fecha: string, tipoMenu: TipoMenu, ordenDia: number): string {
  return `${fecha}|${tipoMenu}|${ordenDia}`;
}

export function separarClave(clave: string): ComidaAsignada & { comidaId: 0 } {
  const [fecha, tipoMenu, orden] = clave.split("|");
  return { fecha, tipoMenu: tipoMenu as TipoMenu, ordenDia: Number(orden), comidaId: 0 };
}

export function nombreTurno(tipoMenu: TipoMenu, ordenDia: number): string {
  return (
    TURNOS.find((t) => t.tipoMenu === tipoMenu && t.ordenDia === ordenDia)?.nombre ??
    `${NOMBRE_TIPO_MENU[tipoMenu]} (turno ${ordenDia})`
  );
}

/** Turnos a mostrar: los habituales más los que ya use la reserva, ordenados. */
export function turnosDelPlan(plan: PlanComidas): Turno[] {
  const turnos = [...TURNOS];
  for (const clave of Object.keys(plan)) {
    const { tipoMenu, ordenDia } = separarClave(clave);
    if (!turnos.some((t) => t.tipoMenu === tipoMenu && t.ordenDia === ordenDia)) {
      turnos.push({ tipoMenu, ordenDia, nombre: nombreTurno(tipoMenu, ordenDia) });
    }
  }
  const ordenTipo = { D: 0, M: 1, C: 2 };
  return turnos.sort((a, b) => a.ordenDia - b.ordenDia || ordenTipo[a.tipoMenu] - ordenTipo[b.tipoMenu]);
}

export function planDesdeReserva(lineas: Pick<ReservaComida, "fecha" | "tipoMenu" | "ordenDia" | "comidaId">[]): PlanComidas {
  const plan: PlanComidas = {};
  for (const l of lineas) plan[claveTurno(l.fecha.slice(0, 10), l.tipoMenu, l.ordenDia)] = l.comidaId;
  return plan;
}

/** Lista para la API, ordenada por fecha y turno. */
export function asignacionesDesdePlan(plan: PlanComidas): ComidaAsignada[] {
  return Object.entries(plan)
    .filter(([, comidaId]) => comidaId > 0)
    .map(([clave, comidaId]) => ({ ...separarClave(clave), comidaId }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.ordenDia - b.ordenDia);
}

/** Quita del plan las comidas fuera de la estancia (al cambiar las fechas). */
export function recortarPlan(
  plan: PlanComidas,
  inicio: string,
  fin: string,
): { plan: PlanComidas; quitadas: number } {
  const recortado: PlanComidas = {};
  let quitadas = 0;
  for (const [clave, comidaId] of Object.entries(plan)) {
    const { fecha } = separarClave(clave);
    if (fecha >= inicio && fecha <= fin) recortado[clave] = comidaId;
    else quitadas += 1;
  }
  return { plan: recortado, quitadas };
}

/** Asigna la misma comida a un turno en todos los días de la estancia. */
export function asignarATodosLosDias(
  plan: PlanComidas,
  dias: string[],
  turno: Pick<Turno, "tipoMenu" | "ordenDia">,
  comidaId: number | null,
): PlanComidas {
  const nuevo = { ...plan };
  for (const dia of dias) {
    const clave = claveTurno(dia, turno.tipoMenu, turno.ordenDia);
    if (comidaId) nuevo[clave] = comidaId;
    else delete nuevo[clave];
  }
  return nuevo;
}

/**
 * Valida el plan como lo hará la API. `conservadas` son las claves que la
 * reserva ya tenía con esa misma comida: se mantienen aunque la comida se
 * haya desactivado después.
 */
export function validarPlan(
  plan: PlanComidas,
  inicio: string,
  fin: string,
  comidas: Pick<Comida, "id" | "tipoMenu" | "nombre" | "activo">[],
  conservadas: PlanComidas = {},
): string[] {
  const errores: string[] = [];
  if (!esDiaValido(inicio) || !esDiaValido(fin) || inicio >= fin) {
    if (Object.keys(plan).length > 0) {
      errores.push("Indica primero unas fechas de entrada y salida válidas para el plan de comidas.");
    }
    return errores;
  }
  const porId = new Map(comidas.map((c) => [c.id, c]));
  for (const [clave, comidaId] of Object.entries(plan)) {
    if (!comidaId) continue;
    const { fecha, tipoMenu, ordenDia } = separarClave(clave);
    const turno = nombreTurno(tipoMenu, ordenDia);
    if (fecha < inicio || fecha > fin) {
      errores.push(`${turno} del ${fecha}: queda fuera de la estancia (${inicio} a ${fin}).`);
      continue;
    }
    if (conservadas[clave] === comidaId) continue;
    const comida = porId.get(comidaId);
    if (!comida) {
      errores.push(`${turno} del ${fecha}: la comida ya no existe en el catálogo.`);
    } else if (!comida.activo) {
      errores.push(`${turno} del ${fecha}: «${comida.nombre}» está inactiva.`);
    } else if (comida.tipoMenu !== tipoMenu) {
      errores.push(`${turno} del ${fecha}: «${comida.nombre}» no es de tipo ${NOMBRE_TIPO_MENU[tipoMenu].toLowerCase()}.`);
    }
  }
  return errores;
}

/** Días de la estancia en los que se puede servir comida (entrada a salida, incluidas). */
export function diasDelPlan(inicio: string, fin: string): string[] {
  if (!esDiaValido(inicio) || !esDiaValido(fin) || inicio >= fin) return [];
  return diasEntre(inicio, fin);
}

/** Agrupa las líneas de comida de una reserva por día, en orden de turno. */
export function comidasPorDia<T extends Pick<ReservaComida, "fecha" | "ordenDia">>(lineas: T[]) {
  const grupos = new Map<string, T[]>();
  for (const l of [...lineas].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.ordenDia - b.ordenDia)) {
    const dia = l.fecha.slice(0, 10);
    grupos.set(dia, [...(grupos.get(dia) ?? []), l]);
  }
  return [...grupos.entries()].map(([fecha, comidas]) => ({ fecha, comidas }));
}

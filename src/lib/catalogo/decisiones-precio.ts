import type { CamposDecisionPrecio } from "../api/endpoints";
import type { OpcionPrecio, ReservaAfectada } from "../api/tipos";
import { formatearDinero } from "../formato";

/** Decisión elegida para cada reserva afectada (sin decidir = ausente). */
export type Decisiones = Partial<Record<number, OpcionPrecio>>;

export const NOMBRE_OPCION: Record<OpcionPrecio, string> = {
  nuevo: "Precio nuevo",
  anterior: "Mantener anterior",
};

/**
 * Decisiones con las que se abre el diálogo. Si se reabre (p. ej. porque la
 * API devolvió más reservas sin decisión), se conservan las que ya se habían
 * tomado para las reservas que siguen afectadas.
 */
export function decisionesIniciales(
  afectadas: ReservaAfectada[],
  previas: Decisiones = {},
): Decisiones {
  const resultado: Decisiones = {};
  for (const a of afectadas) {
    const previa = previas[a.reservacionId];
    if (previa) resultado[a.reservacionId] = previa;
  }
  return resultado;
}

export function decidir(
  decisiones: Decisiones,
  reservacionId: number,
  opcion: OpcionPrecio,
): Decisiones {
  return { ...decisiones, [reservacionId]: opcion };
}

/** "Aplicar a todas": la misma opción para cada reserva de la lista. */
export function aplicarATodas(
  afectadas: ReservaAfectada[],
  opcion: OpcionPrecio,
): Decisiones {
  return Object.fromEntries(afectadas.map((a) => [a.reservacionId, opcion]));
}

/** Opción que comparten todas las reservas, o null si falta alguna o difieren. */
export function opcionComun(
  afectadas: ReservaAfectada[],
  decisiones: Decisiones,
): OpcionPrecio | null {
  if (afectadas.length === 0) return null;
  const primera = decisiones[afectadas[0].reservacionId];
  if (!primera) return null;
  return afectadas.every((a) => decisiones[a.reservacionId] === primera)
    ? primera
    : null;
}

export function sinDecidir(
  afectadas: ReservaAfectada[],
  decisiones: Decisiones,
): ReservaAfectada[] {
  return afectadas.filter((a) => !decisiones[a.reservacionId]);
}

export function contarDecisiones(
  afectadas: ReservaAfectada[],
  decisiones: Decisiones,
): Record<OpcionPrecio, number> {
  const cuenta = { nuevo: 0, anterior: 0 };
  for (const a of afectadas) {
    const d = decisiones[a.reservacionId];
    if (d) cuenta[d]++;
  }
  return cuenta;
}

/**
 * Campos del PATCH. Se envía siempre una decisión explícita por reserva (y no
 * `aplicarPrecioATodas`), aunque se haya usado "aplicar a todas": así, si
 * entre la consulta y el guardado aparece otra reserva afectada, la API
 * responde 409 con ella en vez de aplicarle una opción que nadie vio.
 */
export function camposDecision(
  afectadas: ReservaAfectada[],
  decisiones: Decisiones,
): CamposDecisionPrecio {
  const faltan = sinDecidir(afectadas, decisiones);
  if (faltan.length > 0) {
    throw new Error(
      `Faltan decisiones para las reservas ${faltan.map((a) => a.reservacionId).join(", ")}`,
    );
  }
  if (afectadas.length === 0) return {};
  return {
    decisionesPrecio: afectadas.map((a) => ({
      reservacionId: a.reservacionId,
      precio: decisiones[a.reservacionId]!,
    })),
  };
}

/** "$3.00" o "$3.00 y $2.50" si la reserva tiene el elemento a varios precios. */
export function textoPreciosEnReserva(precios: number[]): string {
  const textos = precios.map(formatearDinero);
  if (textos.length <= 1) return textos[0] ?? "—";
  return `${textos.slice(0, -1).join(", ")} y ${textos[textos.length - 1]}`;
}

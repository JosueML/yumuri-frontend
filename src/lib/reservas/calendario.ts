import type { Reserva } from "../api/tipos";
import { sumarDias } from "../fechas";

export interface DiaCalendario {
  fecha: string;
  delMes: boolean;
  /** Reservas que ocupan la noche de ese día ([inicio, fin)). */
  ocupacion: Reserva[];
  /** Reservas que salen ese día (sin ocupar la noche). */
  salidas: Reserva[];
}

/** Estados que se muestran en el calendario (rechazadas y canceladas no ocupan). */
export const ESTADOS_CALENDARIO = ["A", "F", "P"] as const;

/**
 * Cuadrícula de un mes ('YYYY-MM') en semanas de lunes a domingo, con las
 * reservas aprobadas, finalizadas y pendientes de cada día.
 */
export function semanasDelMes(mes: string, reservas: Reserva[]): DiaCalendario[][] {
  const primero = `${mes}-01`;
  const diaSemana = (new Date(`${primero}T00:00:00Z`).getUTCDay() + 6) % 7; // 0 = lunes
  let dia = sumarDias(primero, -diaSemana);
  const visibles = reservas.filter((r) => (ESTADOS_CALENDARIO as readonly string[]).includes(r.estado));
  const orden = { A: 0, F: 1, P: 2, R: 3, C: 4 };
  const semanas: DiaCalendario[][] = [];
  do {
    const semana: DiaCalendario[] = [];
    for (let i = 0; i < 7; i++) {
      semana.push({
        fecha: dia,
        delMes: dia.startsWith(mes),
        ocupacion: visibles
          .filter((r) => r.fechaInicio <= dia && dia < r.fechaFin)
          .sort((a, b) => orden[a.estado] - orden[b.estado] || a.id - b.id),
        salidas: visibles.filter((r) => r.fechaFin === dia),
      });
      dia = sumarDias(dia, 1);
    }
    semanas.push(semana);
  } while (dia.startsWith(mes));
  return semanas;
}

/** Reservas visibles que tocan el mes, ordenadas por entrada. */
export function reservasDelMes(mes: string, reservas: Reserva[]): Reserva[] {
  const inicio = `${mes}-01`;
  const fin = `${mes}-31`;
  return reservas
    .filter((r) => (ESTADOS_CALENDARIO as readonly string[]).includes(r.estado))
    .filter((r) => r.fechaInicio <= fin && r.fechaFin > inicio)
    .sort((a, b) => a.fechaInicio.localeCompare(b.fechaInicio) || a.id - b.id);
}

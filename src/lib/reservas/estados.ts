import type { EstadoReserva, Reserva, Rol } from "../api/tipos";
import { puede } from "../permisos";

export const ESTADOS: EstadoReserva[] = ["P", "A", "F", "R", "C"];

export const NOMBRE_ESTADO: Record<EstadoReserva, string> = {
  P: "Pendiente",
  A: "Aprobada",
  R: "Rechazada",
  C: "Cancelada",
  F: "Finalizada",
};

export const DESCRIPCION_ESTADO: Record<EstadoReserva, string> = {
  P: "Solicitud a la espera de aprobación. Puede cruzarse con otras solicitudes.",
  A: "Ocupa sus fechas en exclusiva: ninguna otra reserva puede aprobarse en ellas.",
  R: "Solicitud rechazada. Sus datos ya no cambian.",
  C: "Reserva cancelada. Sus datos ya no cambian.",
  F: "La estancia terminó. Sus datos y precios quedan congelados.",
};

/** Clases de la insignia de cada estado. */
export const ESTILO_ESTADO: Record<EstadoReserva, string> = {
  P: "bg-amber-100 text-amber-900 ring-amber-300",
  A: "bg-marca-100 text-marca-900 ring-marca-300",
  F: "bg-sky-100 text-sky-900 ring-sky-300",
  R: "bg-rose-100 text-rose-900 ring-rose-300",
  C: "bg-stone-200 text-stone-700 ring-stone-300",
};

export interface AccionesReserva {
  editar: boolean;
  aprobar: boolean;
  rechazar: boolean;
  cancelar: boolean;
  finalizar: boolean;
  eliminar: boolean;
  verHistorial: boolean;
}

/**
 * Qué se puede hacer con una reserva según su estado, sus fechas y el rol
 * (mismas reglas que la API: P→A|R|C, A→C|F; solo se editan las abiertas).
 */
export function accionesDisponibles(
  reserva: Pick<Reserva, "estado" | "fechaInicio" | "fechaFin">,
  rol: Rol,
  diaHoy: string,
): AccionesReserva {
  const gestiona = puede(rol, "gestionarReservas");
  const terminada = reserva.fechaFin < diaHoy;
  const abierta = (reserva.estado === "P" || reserva.estado === "A") && !terminada;
  return {
    editar: gestiona && abierta,
    aprobar: gestiona && reserva.estado === "P" && !terminada,
    rechazar: gestiona && reserva.estado === "P",
    cancelar: gestiona && abierta,
    finalizar: gestiona && reserva.estado === "A" && reserva.fechaInicio <= diaHoy,
    eliminar: puede(rol, "eliminarReservas"),
    verHistorial: puede(rol, "verHistorialReserva"),
  };
}

/** Clases de un filtro de estado marcado (deben ser literales para Tailwind). */
export const ESTILO_FILTRO_ACTIVO: Record<EstadoReserva, string> = {
  P: "peer-checked:bg-amber-100 peer-checked:text-amber-950 peer-checked:ring-amber-400",
  A: "peer-checked:bg-marca-100 peer-checked:text-marca-950 peer-checked:ring-marca-400",
  F: "peer-checked:bg-sky-100 peer-checked:text-sky-950 peer-checked:ring-sky-400",
  R: "peer-checked:bg-rose-100 peer-checked:text-rose-950 peer-checked:ring-rose-400",
  C: "peer-checked:bg-stone-200 peer-checked:text-stone-900 peer-checked:ring-stone-400",
};

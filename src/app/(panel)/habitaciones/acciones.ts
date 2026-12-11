"use server";

import type { CamposDecisionPrecio } from "@/lib/api/endpoints";
import { habitacionesApi } from "@/lib/api/endpoints";
import type { Habitacion, ReservaAfectada } from "@/lib/api/tipos";
import { accionesCatalogo } from "@/lib/catalogo/acciones-servidor";
import {
  cambiosHabitacion,
  datosHabitacion,
  validarHabitacion,
  type ValoresHabitacion,
} from "@/lib/catalogo/formularios";
import type { Resultado } from "@/lib/resultado";

const acciones = accionesCatalogo({
  api: habitacionesApi,
  ruta: "/habitaciones",
  validar: validarHabitacion,
  datos: datosHabitacion,
  cambios: cambiosHabitacion,
});

export async function guardarHabitacion(
  id: number | null,
  valores: ValoresHabitacion,
  decision?: CamposDecisionPrecio,
): Promise<Resultado<Habitacion>> {
  return acciones.guardar(id, valores, decision);
}

export async function afectadasHabitacion(id: number, precio: number): Promise<Resultado<ReservaAfectada[]>> {
  return acciones.afectadas(id, precio);
}

export async function eliminarHabitacion(id: number): Promise<Resultado<{ deleted: boolean }>> {
  return acciones.eliminar(id);
}

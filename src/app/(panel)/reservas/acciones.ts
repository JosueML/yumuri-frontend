"use server";

import { revalidatePath } from "next/cache";
import { ejecutar } from "@/lib/acciones";
import { comidasApi, reservasApi } from "@/lib/api/endpoints";
import type { Reserva, RespuestaAprobar, ResumenReserva } from "@/lib/api/tipos";
import { hoy } from "@/lib/fechas";
import { PERMISOS } from "@/lib/permisos";
import { datosParaApi, esValida, validarReserva, type ValoresReserva } from "@/lib/reservas/formulario";
import { planDesdeReserva } from "@/lib/reservas/plan-comidas";
import type { Resultado } from "@/lib/resultado";
import { exigirRol } from "@/lib/sesion";

function fallo(mensaje: string, mensajes: string[] = [mensaje]): Extract<Resultado, { ok: false }> {
  return { ok: false, status: 400, mensaje, mensajes, cuerpo: null };
}

function refrescar(id?: number) {
  revalidatePath("/reservas");
  revalidatePath("/calendario");
  revalidatePath("/");
  if (id) revalidatePath(`/reservas/${id}`);
}

/** Crea (sin id) o actualiza una reserva, validando antes como la API. */
export async function guardarReserva(
  id: number | null,
  valores: ValoresReserva,
): Promise<Resultado<Reserva>> {
  await exigirRol(PERMISOS.gestionarReservas);

  // Se revalida en el servidor: el cliente podría saltarse la validación.
  const comidas = await ejecutar(comidasApi.listar);
  if (!comidas.ok) return comidas;
  let original: Reserva | undefined;
  if (id) {
    const actual = await ejecutar((c) => reservasApi.obtener(c, id));
    if (!actual.ok) return actual;
    original = actual.datos;
  }
  const validacion = validarReserva(valores, {
    hoy: hoy(),
    comidas: comidas.datos,
    fechaInicioOriginal: original?.fechaInicio.slice(0, 10),
    planOriginal: original ? planDesdeReserva(original.comidas) : undefined,
  });
  if (!esValida(validacion)) {
    const mensajes = [...Object.values(validacion.erroresCampo), ...validacion.erroresPlan].filter(
      (m): m is string => !!m,
    );
    return fallo(mensajes[0], mensajes);
  }

  const datos = datosParaApi(valores, !!id);
  const resultado = await ejecutar((c) =>
    id ? reservasApi.actualizar(c, id, datos) : reservasApi.crear(c, datos),
  );
  if (resultado.ok) refrescar(resultado.datos.id);
  return resultado;
}

export async function obtenerConflictos(id: number): Promise<Resultado<ResumenReserva[]>> {
  await exigirRol(PERMISOS.gestionarReservas);
  return ejecutar((c) => reservasApi.conflictos(c, id));
}

export async function aprobarReserva(
  id: number,
  rechazarIds: number[],
  motivoRechazo: string,
): Promise<Resultado<RespuestaAprobar>> {
  await exigirRol(PERMISOS.gestionarReservas);
  const motivo = motivoRechazo.trim();
  if (rechazarIds.length > 0 && !motivo) {
    return fallo("Escribe el motivo del rechazo de las solicitudes seleccionadas.");
  }
  const resultado = await ejecutar((c) =>
    reservasApi.aprobar(c, id, rechazarIds.length > 0 ? { rechazarIds, motivoRechazo: motivo } : {}),
  );
  if (resultado.ok) {
    refrescar(id);
    resultado.datos.rechazadas.forEach((r) => revalidatePath(`/reservas/${r}`));
  }
  return resultado;
}

export async function cambiarEstadoReserva(
  id: number,
  accion: "rechazar" | "cancelar" | "finalizar",
  motivo = "",
): Promise<Resultado<Reserva>> {
  await exigirRol(PERMISOS.gestionarReservas);
  if (accion !== "finalizar" && !motivo.trim()) {
    return fallo(`Escribe el motivo para ${accion} la reserva.`);
  }
  const resultado = await ejecutar((c) =>
    accion === "finalizar"
      ? reservasApi.finalizar(c, id)
      : reservasApi[accion](c, id, motivo.trim()),
  );
  if (resultado.ok) refrescar(id);
  return resultado;
}

export async function eliminarReserva(id: number): Promise<Resultado<{ deleted: boolean }>> {
  await exigirRol(PERMISOS.eliminarReservas);
  const resultado = await ejecutar((c) => reservasApi.eliminar(c, id));
  if (resultado.ok) refrescar();
  return resultado;
}

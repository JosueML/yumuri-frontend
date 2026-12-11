"use server";

import { publicoApi } from "@/lib/api/endpoints";
import type { DisponibilidadPublica, RespuestaSolicitudPublica } from "@/lib/api/tipos";
import { esDiaValido, hoy } from "@/lib/fechas";
import { configuracionPublica, ejecutarPublico } from "@/lib/publico/servidor";
import { datosParaApi, esValida, validarReserva, type ValoresReserva } from "@/lib/reservas/formulario";
import type { Resultado } from "@/lib/resultado";

function fallo(status: number, mensajes: string[]): Extract<Resultado, { ok: false }> {
  return { ok: false, status, mensaje: mensajes[0], mensajes, cuerpo: null };
}

/** Disponibilidad de un rango [entrada, salida) para el formulario público. */
export async function consultarDisponibilidad(
  fechaInicio: string,
  fechaFin: string,
): Promise<Resultado<DisponibilidadPublica>> {
  if (!esDiaValido(fechaInicio) || !esDiaValido(fechaFin) || fechaFin <= fechaInicio) {
    return fallo(400, ["Elige una entrada y una salida posterior."]);
  }
  return ejecutarPublico((c) => publicoApi.disponibilidad(c, fechaInicio, fechaFin));
}

/**
 * Envía la solicitud pública. Se valida antes como la API (con el mínimo y el
 * máximo de personas de la configuración); `sitioWeb` es el campo trampa y se
 * envía tal cual: si un robot lo rellena, la API finge aceptar sin guardar.
 */
export async function enviarSolicitud(
  valores: ValoresReserva,
  sitioWeb: string,
  captchaToken: string | null,
): Promise<Resultado<RespuestaSolicitudPublica>> {
  const config = await configuracionPublica();
  if (!config) return fallo(0, ["No se pudo conectar con el sistema de reservas. Inténtalo de nuevo en unos minutos."]);
  if (!config.solicitudPublicaHabilitada) {
    return fallo(403, ["Las solicitudes en línea no están habilitadas. Contacta directamente con el campamento."]);
  }

  const catalogo = await ejecutarPublico(publicoApi.catalogo);
  if (!catalogo.ok) return catalogo;
  const validacion = validarReserva(valores, {
    hoy: hoy(),
    comidas: catalogo.datos.comidas.map((c) => ({ ...c, activo: true })),
    personasMinimas: config.personasMinimas,
    personasMaximas: config.capacidadMaximaTotal,
  });
  if (!esValida(validacion)) {
    const mensajes = [...Object.values(validacion.erroresCampo), ...validacion.erroresPlan].filter(
      (m): m is string => !!m,
    );
    return fallo(400, mensajes);
  }

  return ejecutarPublico((c) =>
    publicoApi.solicitar(c, {
      ...datosParaApi(valores, false),
      sitioWeb,
      ...(config.captcha.activo ? { captchaToken } : {}),
    }),
  );
}

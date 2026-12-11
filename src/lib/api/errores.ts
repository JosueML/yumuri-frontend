import type { ReservaAfectada, ResumenReserva } from "./tipos";

/** Cuerpo de error de la API: `{statusCode, message, error}` más campos extra en algunos 409. */
export interface CuerpoError {
  statusCode?: number;
  message?: string | string[];
  error?: string;
  reservasOcupantes?: ResumenReserva[];
  reservasSinDecision?: ReservaAfectada[];
}

const MENSAJES_POR_ESTADO: Record<number, string> = {
  400: "Los datos enviados no son válidos.",
  401: "Tu sesión ha caducado. Vuelve a iniciar sesión.",
  403: "No tienes permiso para realizar esta acción.",
  404: "No se encontró el recurso solicitado.",
  409: "La operación choca con el estado actual de los datos.",
  429: "Demasiadas peticiones seguidas. Espera un minuto y vuelve a intentarlo.",
  500: "Error inesperado en el servidor de la API.",
  503: "La API no está disponible en este momento.",
};

/** Error de una llamada a la API con el mensaje listo para mostrar. */
export class ApiError extends Error {
  readonly status: number;
  /** Mensajes individuales (las validaciones llegan como lista). */
  readonly mensajes: string[];
  readonly cuerpo: CuerpoError | null;

  constructor(status: number, cuerpo: CuerpoError | null, mensajes: string[]) {
    super(mensajes.join(" "));
    this.name = "ApiError";
    this.status = status;
    this.cuerpo = cuerpo;
    this.mensajes = mensajes;
  }
}

/** Error de red: la API no respondió. */
export class ApiNoDisponibleError extends Error {
  constructor(causa?: unknown) {
    super("No se pudo conectar con la API. Comprueba que esté en marcha.");
    this.name = "ApiNoDisponibleError";
    this.cause = causa;
  }
}

function esCuerpoError(valor: unknown): valor is CuerpoError {
  return typeof valor === "object" && valor !== null;
}

/** Extrae los mensajes de un cuerpo de error; si no hay, usa uno genérico según el estado. */
export function mensajesDeError(status: number, cuerpo: unknown): string[] {
  if (esCuerpoError(cuerpo)) {
    const { message } = cuerpo;
    if (Array.isArray(message)) {
      const lista = message.filter(
        (m): m is string => typeof m === "string" && m.trim() !== "",
      );
      if (lista.length > 0) return lista;
    } else if (typeof message === "string" && message.trim() !== "") {
      return [message];
    }
  }
  return [
    MENSAJES_POR_ESTADO[status] ??
      `La API respondió con un error inesperado (${status}).`,
  ];
}

export function crearApiError(status: number, cuerpo: unknown): ApiError {
  return new ApiError(
    status,
    esCuerpoError(cuerpo) ? cuerpo : null,
    mensajesDeError(status, cuerpo),
  );
}

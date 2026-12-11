import type { CalendarioPublico, ConfiguracionPublica, DisponibilidadPublica, ModoCoincidencias } from "../api/tipos";
import { formatearFecha } from "../formato";

export type Tono = "libre" | "aviso" | "bloqueado";

export interface LecturaDisponibilidad {
  tono: Tono;
  titulo: string;
  detalle: string;
}

/** Fechas legibles separadas por comas: "10 mar 2027, 11 mar 2027 y 12 mar 2027". */
export function listarDias(dias: string[], maximo = 6): string {
  const textos = dias.slice(0, maximo).map((d) => formatearFecha(d));
  const resto = dias.length - textos.length;
  if (resto > 0) return `${textos.join(", ")} y ${resto} ${resto === 1 ? "día más" : "días más"}`;
  if (textos.length <= 1) return textos[0] ?? "";
  return `${textos.slice(0, -1).join(", ")} y ${textos.at(-1)}`;
}

/**
 * Qué significa la respuesta de disponibilidad para quien solicita, según la
 * regla del campamento: con `permitir` los días ocupados son solo un aviso
 * (la solicitud se envía igual); con las reglas de bloqueo la API la rechazará.
 */
export function interpretarDisponibilidad(d: DisponibilidadPublica): LecturaDisponibilidad {
  const conSolicitudes = d.diasConSolicitudes ?? [];
  if (d.disponible && d.diasOcupados.length === 0 && conSolicitudes.length === 0) {
    return { tono: "libre", titulo: "Las fechas están libres", detalle: d.descripcionRegla };
  }
  const partes: string[] = [];
  if (d.diasOcupados.length > 0) partes.push(`Ocupados por una reserva confirmada: ${listarDias(d.diasOcupados)}.`);
  if (conSolicitudes.length > 0) partes.push(`Con otra solicitud pendiente: ${listarDias(conSolicitudes)}.`);
  const bloquea = bloqueaSolicitud(d.regla, d.diasOcupados.length > 0, conSolicitudes.length > 0);
  return bloquea
    ? {
        tono: "bloqueado",
        titulo: "Estas fechas no se pueden solicitar",
        detalle: `${partes.join(" ")} ${d.descripcionRegla} Elige otras fechas.`,
      }
    : {
        tono: "aviso",
        titulo: "Hay días ocupados en estas fechas",
        detalle: `${partes.join(" ")} Puedes enviar la solicitud igualmente. ${d.descripcionRegla}`,
      };
}

/** Si la API rechazará (409) una solicitud con estos días ocupados. */
export function bloqueaSolicitud(regla: ModoCoincidencias, hayOcupados: boolean, hayPendientes: boolean): boolean {
  if (regla === "bloquear_todas") return hayOcupados || hayPendientes;
  if (regla === "bloquear_aprobadas") return hayOcupados;
  return false;
}

export type EstadoDia = "libre" | "ocupado" | "solicitado" | "pasado";

export interface DiaPublico {
  dia: string;
  numero: number;
  estado: EstadoDia;
}

/** Semanas (de lunes a domingo) del mes, con huecos (null) antes del día 1 y después del último. */
export function semanasCalendarioPublico(
  cal: Pick<CalendarioPublico, "mes" | "diasOcupados" | "diasConSolicitudes">,
  hoy: string,
): (DiaPublico | null)[][] {
  const [anio, mes] = cal.mes.split("-").map(Number);
  const totalDias = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  const primero = (new Date(Date.UTC(anio, mes - 1, 1)).getUTCDay() + 6) % 7; // lunes = 0
  const ocupados = new Set(cal.diasOcupados);
  const pendientes = new Set(cal.diasConSolicitudes ?? []);
  const celdas: (DiaPublico | null)[] = Array.from({ length: primero }, () => null);
  for (let n = 1; n <= totalDias; n++) {
    const dia = `${cal.mes}-${String(n).padStart(2, "0")}`;
    const estado: EstadoDia = ocupados.has(dia)
      ? "ocupado"
      : pendientes.has(dia)
        ? "solicitado"
        : dia < hoy
          ? "pasado"
          : "libre";
    celdas.push({ dia, numero: n, estado });
  }
  while (celdas.length % 7 !== 0) celdas.push(null);
  const semanas: (DiaPublico | null)[][] = [];
  for (let i = 0; i < celdas.length; i += 7) semanas.push(celdas.slice(i, i + 7));
  return semanas;
}

export type EstadoCaptcha =
  | { tipo: "inactivo" }
  | { tipo: "widget"; proveedor: ProveedorCaptcha; clave: string }
  | { tipo: "no-disponible"; proveedor: string | null };

/** Proveedores con widget en el formulario. Añadir uno aquí y en `widget-captcha.tsx`. */
export const PROVEEDORES_CAPTCHA = ["turnstile"] as const;
export type ProveedorCaptcha = (typeof PROVEEDORES_CAPTCHA)[number];

/**
 * Qué hacer con el CAPTCHA según la configuración: nada si no está activo;
 * mostrar el widget si el proveedor está soportado y hay clave pública; si no,
 * el formulario no se puede enviar (la API rechazaría la solicitud sin token).
 */
export function estadoCaptcha(captcha: ConfiguracionPublica["captcha"]): EstadoCaptcha {
  if (!captcha.activo) return { tipo: "inactivo" };
  const proveedor = PROVEEDORES_CAPTCHA.find((p) => p === captcha.proveedor);
  if (proveedor && captcha.clavePublica) return { tipo: "widget", proveedor, clave: captcha.clavePublica };
  return { tipo: "no-disponible", proveedor: captcha.proveedor };
}

import type { ConfiguracionPublica } from "../api/tipos";

export interface AccesoPublico {
  href: "/solicitar" | "/disponibilidad";
  /** Texto corto para la navegación de las páginas públicas. */
  texto: string;
}

/**
 * Páginas públicas que el campamento tiene activas según `GET /publico/configuracion`.
 * Sin configuración (la API no responde) no se ofrece ninguna: esas páginas
 * tampoco funcionarían y solo mostrarían que el servicio no está disponible.
 */
export function accesosPublicos(config: ConfiguracionPublica | null): AccesoPublico[] {
  if (!config) return [];
  const accesos: AccesoPublico[] = [];
  if (config.solicitudPublicaHabilitada) accesos.push({ href: "/solicitar", texto: "Solicitar reserva" });
  if (config.disponibilidadPublica) accesos.push({ href: "/disponibilidad", texto: "Disponibilidad" });
  return accesos;
}

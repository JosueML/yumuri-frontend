import type { RegistroAuditoria } from "./api/tipos";

/**
 * La auditoría guarda "MÉTODO /ruta" de cada petición atendida (también las
 * consultas). Aquí se traduce a una descripción legible y a un enlace.
 */

export type Metodo = "POST" | "PATCH" | "PUT" | "DELETE" | "GET" | "OTRO";

/** Filtro por tipo: "cambios" agrupa todo lo que no es una consulta. */
export type TipoFiltro = "cambios" | "POST" | "PATCH" | "DELETE" | "GET" | "sesiones";

export const FILTROS_TIPO: { valor: TipoFiltro; nombre: string }[] = [
  { valor: "cambios", nombre: "Solo cambios" },
  { valor: "POST", nombre: "Altas y acciones" },
  { valor: "PATCH", nombre: "Modificaciones" },
  { valor: "DELETE", nombre: "Eliminaciones" },
  { valor: "GET", nombre: "Consultas" },
  { valor: "sesiones", nombre: "Inicios de sesión" },
];

export interface AccionLegible {
  metodo: Metodo;
  ruta: string;
  descripcion: string;
  enlace: string | null;
}

const RECURSOS: Record<string, { singular: string; plural: string; femenino: boolean; ruta: string | null }> = {
  reservaciones: { singular: "reserva", plural: "las reservas", femenino: true, ruta: "/reservas" },
  comidas: { singular: "comida", plural: "las comidas", femenino: true, ruta: "/comidas" },
  habitaciones: { singular: "habitación", plural: "las habitaciones", femenino: true, ruta: "/habitaciones" },
  usuarios: { singular: "usuario", plural: "los usuarios", femenino: false, ruta: "/usuarios" },
};

const ACCIONES_RESERVA: Record<string, string> = {
  aprobar: "Aprobó",
  rechazar: "Rechazó",
  cancelar: "Canceló",
  finalizar: "Finalizó",
};

function metodoDe(texto: string): Metodo {
  return (["POST", "PATCH", "PUT", "DELETE", "GET"] as const).find((m) => m === texto) ?? "OTRO";
}

export function interpretarAccion(registro: Pick<RegistroAuditoria, "accion" | "recurso">): AccionLegible {
  const [metodoTexto = "", rutaAccion = ""] = registro.accion.split(" ", 2);
  const metodo = metodoDe(metodoTexto.toUpperCase());
  const ruta = registro.recurso || rutaAccion || "";
  const partes = ruta.split("?")[0].split("/").filter(Boolean);
  const [recurso, idTexto, sub] = partes;
  const id = idTexto && /^\d+$/.test(idTexto) ? Number(idTexto) : null;
  const info = recurso ? RECURSOS[recurso] : undefined;

  const resultado = (descripcion: string, enlace: string | null = null): AccionLegible => ({
    metodo,
    ruta,
    descripcion,
    enlace,
  });

  if (recurso === "auth" && idTexto === "login") return resultado("Inició sesión");
  if (recurso === "auth" && idTexto === "me" && sub === "password") return resultado("Cambió su contraseña");
  if (recurso === "auth" && idTexto === "me") return resultado("Consultó su sesión");
  if (recurso === "historial" && metodo === "GET") return resultado("Consultó el historial de cambios", "/historial");
  if (recurso === "auditoria" && metodo === "GET") return resultado("Consultó la auditoría", "/auditoria");
  if (!info) return resultado(`${metodoTexto} ${ruta}`.trim());

  const art = info.femenino ? "la" : "el";
  const una = info.femenino ? "una" : "un";
  const detalle = id && info.ruta && metodo !== "DELETE" ? `${info.ruta}/${id}` : null;
  const etiqueta = id ? `${info.singular} #${id}` : info.singular;

  if (metodo === "GET") {
    if (!id) return resultado(`Consultó ${info.plural}`, info.ruta);
    if (sub === "conflictos") return resultado(`Consultó los solapes de la reserva #${id}`, detalle);
    if (sub === "historial" || sub === "historial-precios") return resultado(`Consultó el historial de ${art} ${etiqueta}`, detalle);
    if (sub === "reservas-afectadas") return resultado(`Consultó las reservas afectadas por un precio de ${art} ${etiqueta}`, detalle);
    return resultado(`Consultó ${art} ${etiqueta}`, detalle);
  }
  if (recurso === "reservaciones" && id && sub && ACCIONES_RESERVA[sub]) {
    return resultado(`${ACCIONES_RESERVA[sub]} la reserva #${id}`, detalle);
  }
  if (metodo === "POST" && !id) return resultado(`Creó ${una} ${info.singular}`, info.ruta);
  if (metodo === "PATCH" || metodo === "PUT") return resultado(`Modificó ${art} ${etiqueta}`, detalle);
  if (metodo === "DELETE") return resultado(`Eliminó ${art} ${etiqueta}`);
  return resultado(`${metodoTexto} ${ruta}`.trim(), detalle);
}

export interface FiltrosAuditoria {
  tipo: TipoFiltro | null;
  q: string;
}

export function leerFiltrosAuditoria(params: Record<string, string | string[] | undefined>): FiltrosAuditoria {
  const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const tipo = uno(params.tipo);
  return {
    tipo: FILTROS_TIPO.find((f) => f.valor === tipo)?.valor ?? null,
    q: uno(params.q).trim().slice(0, 100),
  };
}

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Los inicios de sesión son POST, pero no cambian datos: van aparte. */
function cumpleTipo({ metodo, ruta }: AccionLegible, tipo: TipoFiltro | null): boolean {
  const login = ruta.startsWith("/auth/login");
  if (!tipo) return true;
  if (tipo === "sesiones") return login;
  if (tipo === "cambios") return metodo !== "GET" && !login;
  if (tipo === "PATCH") return metodo === "PATCH" || metodo === "PUT";
  if (tipo === "POST") return metodo === "POST" && !login;
  return metodo === tipo;
}

/** Filtra por tipo y por texto en actor, ruta, IP o descripción. */
export function filtrarAuditoria(registros: RegistroAuditoria[], filtros: FiltrosAuditoria): RegistroAuditoria[] {
  const q = normalizar(filtros.q);
  return registros.filter((r) => {
    const accion = interpretarAccion(r);
    if (!cumpleTipo(accion, filtros.tipo)) return false;
    if (!q) return true;
    return [r.actorEmail, r.actorRol, r.ip, accion.ruta, accion.descripcion]
      .filter(Boolean)
      .some((campo) => normalizar(String(campo)).includes(q));
  });
}

/** Navegador y sistema resumidos a partir del User-Agent. */
export function resumirAgente(ua: string | null): string {
  if (!ua) return "—";
  const navegador =
    /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : null;
  const sistema =
    /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : null;
  if (navegador && sistema) return `${navegador} · ${sistema}`;
  return navegador ?? sistema ?? (ua.length > 40 ? `${ua.slice(0, 40)}…` : ua);
}

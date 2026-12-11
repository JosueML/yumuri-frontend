import type { AccionHistorial, CambioHistorial, EntidadHistorial } from "./api/tipos";

export const NOMBRE_ACCION: Record<AccionHistorial, string> = {
  crear: "Creación",
  actualizar: "Cambio",
  eliminar: "Eliminación",
  decision_precio: "Se mantuvo el precio",
};

export const NOMBRE_ENTIDAD: Record<EntidadHistorial, string> = {
  reservacion: "Reserva",
  reserva_habitacion: "Habitación de la reserva",
  reserva_comida: "Comida de la reserva",
  comida: "Comida",
  habitacion: "Habitación",
  usuario: "Usuario",
};

const NOMBRE_CAMPO: Record<string, string> = {
  nombreIglesia: "Iglesia",
  nombreContacto: "Contacto",
  telefonoContacto: "Teléfono",
  emailContacto: "Email",
  fechaInicio: "Entrada",
  fechaFin: "Salida",
  cantPersonas: "Personas",
  observaciones: "Observaciones",
  estado: "Estado",
  motivoEstado: "Motivo",
  precioNoche: "Precio por noche",
  precioPersona: "Precio por persona",
  precioActual: "Precio",
  capacidadMax: "Capacidad",
  aireAcondicionado: "Aire acondicionado",
  tipoMenu: "Tipo de menú",
  numeroItem: "Nº de ítem",
  ordenDia: "Turno",
  activo: "Activo",
  nombre: "Nombre",
  descripcion: "Descripción",
  rol: "Rol",
  email: "Email",
  password: "Contraseña",
  passwordHash: "Contraseña",
  habitacionId: "Habitación",
  comidaId: "Comida",
  fecha: "Fecha",
};

const ROLES: Record<string, string> = { admin: "Administrador", staff: "Personal", viewer: "Consulta" };

const ESTADOS: Record<string, string> = { P: "Pendiente", A: "Aprobada", R: "Rechazada", C: "Cancelada", F: "Finalizada" };

export function nombreCampo(campo: string): string {
  return NOMBRE_CAMPO[campo] ?? campo;
}

export function formatearValor(campo: string, valor: unknown): string {
  if (valor === null || valor === undefined || valor === "") return "—";
  if (campo === "estado" && typeof valor === "string") return ESTADOS[valor] ?? valor;
  if (campo === "rol" && typeof valor === "string") return ROLES[valor] ?? valor;
  if (campo === "password" || campo === "passwordHash") return "(oculta)";
  if (typeof valor === "boolean") return valor ? "Sí" : "No";
  if (typeof valor === "object") return JSON.stringify(valor);
  return String(valor);
}

/** Cambios de un registro como lista legible; en creaciones y borrados se omiten los vacíos. */
export function cambiosLegibles(cambio: CambioHistorial) {
  return Object.entries(cambio.cambios ?? {})
    .filter(([campo]) => !["id", "fechaCreacion", "fechaModificacion", "fechaEliminacion", "reservacionId"].includes(campo))
    .map(([campo, { antes, despues }]) => ({
      campo: nombreCampo(campo),
      antes: formatearValor(campo, antes),
      despues: formatearValor(campo, despues),
    }))
    .filter((c) => cambio.accion === "actualizar" || c.antes !== "—" || c.despues !== "—");
}

/**
 * Resumen de una línea para las altas y bajas de habitaciones y comidas de una
 * reserva (en vez de listar todos sus campos). Null si no aplica.
 */
export function resumenLinea(cambio: CambioHistorial): string | null {
  if (cambio.accion !== "crear" && cambio.accion !== "eliminar") return null;
  if (cambio.entidad !== "reserva_comida" && cambio.entidad !== "reserva_habitacion") return null;
  const valores = Object.fromEntries(
    Object.entries(cambio.cambios ?? {}).map(([k, v]) => [k, cambio.accion === "crear" ? v.despues : v.antes]),
  );
  const precio = valores.precioPersona ?? valores.precioNoche;
  const partes = [
    valores.nombre ? String(valores.nombre) : null,
    valores.fecha ? String(valores.fecha).slice(0, 10) : null,
    precio !== undefined && precio !== null ? `${precio} ${cambio.entidad === "reserva_comida" ? "por persona" : "por noche"}` : null,
  ].filter(Boolean);
  return partes.length > 0 ? partes.join(" · ") : null;
}

/* ------------------------------------------------- historial general */

export const ENTIDADES: EntidadHistorial[] = [
  "reservacion",
  "reserva_habitacion",
  "reserva_comida",
  "comida",
  "habitacion",
  "usuario",
];

export const ACCIONES: AccionHistorial[] = ["crear", "actualizar", "eliminar", "decision_precio"];

export interface FiltrosHistorial {
  entidad: EntidadHistorial | null;
  /** Solo junto con una entidad (la API lo exige). */
  entidadId: number | null;
  accion: AccionHistorial | null;
}

export function leerFiltrosHistorial(params: Record<string, string | string[] | undefined>): FiltrosHistorial {
  const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const entidad = ENTIDADES.find((e) => e === uno(params.entidad)) ?? null;
  const idTexto = uno(params.id).trim().replace(/^#/, "");
  const id = /^\d+$/.test(idTexto) && Number(idTexto) > 0 ? Number(idTexto) : null;
  const accion = ACCIONES.find((a) => a === uno(params.accion)) ?? null;
  return { entidad, entidadId: entidad ? id : null, accion };
}

/** Página de la app donde se ve lo afectado por un cambio (null si ya no existe). */
export function enlaceCambio(c: CambioHistorial): string | null {
  if (c.accion === "eliminar" && (c.entidad === "comida" || c.entidad === "habitacion" || c.entidad === "usuario")) {
    return null;
  }
  switch (c.entidad) {
    case "reservacion":
      return c.accion === "eliminar" ? null : `/reservas/${c.entidadId}`;
    case "reserva_habitacion":
    case "reserva_comida":
      return c.reservacionId ? `/reservas/${c.reservacionId}` : null;
    case "comida":
      return `/comidas/${c.entidadId}`;
    case "habitacion":
      return `/habitaciones/${c.entidadId}`;
    case "usuario":
      return `/usuarios/${c.entidadId}`;
    default:
      return null;
  }
}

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

const ESTADOS: Record<string, string> = { P: "Pendiente", A: "Aprobada", R: "Rechazada", C: "Cancelada", F: "Finalizada" };

export function nombreCampo(campo: string): string {
  return NOMBRE_CAMPO[campo] ?? campo;
}

export function formatearValor(campo: string, valor: unknown): string {
  if (valor === null || valor === undefined || valor === "") return "—";
  if (campo === "estado" && typeof valor === "string") return ESTADOS[valor] ?? valor;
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

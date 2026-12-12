/**
 * Tipos del contrato de la API (yumuri-backend, ver ENDPOINTS.md).
 * Los IDs son enteros y las fechas de estancia, strings 'YYYY-MM-DD'.
 */

export type Rol = "admin" | "staff" | "viewer";

export interface Usuario {
  id: number;
  email: string;
  nombre: string | null;
  rol: Rol;
  fechaCreacion?: string;
  fechaModificacion?: string;
}

export interface RespuestaLogin {
  access_token: string;
  user: Usuario;
}

/** D = desayuno, M = merienda, C = comida (almuerzo o cena). */
export type TipoMenu = "D" | "M" | "C";

export interface Comida {
  id: number;
  tipoMenu: TipoMenu;
  numeroItem: number;
  nombre: string;
  descripcion: string | null;
  precioActual: number;
  activo: boolean;
  fechaCreacion: string;
  fechaModificacion: string;
}

export interface Habitacion {
  id: number;
  nombre: string;
  aireAcondicionado: boolean;
  capacidadMax: number;
  descripcion: string | null;
  precioActual: number;
  activo: boolean;
  fechaCreacion: string;
  fechaModificacion: string;
}

/** P pendiente · A aprobada · R rechazada · C cancelada · F finalizada. */
export type EstadoReserva = "P" | "A" | "R" | "C" | "F";

export interface ReservaHabitacion {
  id: number;
  habitacionId: number;
  nombre: string;
  capacidadMax: number;
  aireAcondicionado?: boolean;
  precioNoche: number;
  noches: number;
  subtotal: number;
}

export interface ReservaComida {
  id: number;
  comidaId: number;
  fecha: string;
  tipoMenu: TipoMenu;
  ordenDia: number;
  numeroItem?: number;
  nombre: string;
  descripcion?: string | null;
  precioPersona: number;
  personas: number;
  subtotal: number;
}

export interface CostosReserva {
  noches: number;
  habitaciones: number;
  comidas: number;
  total: number;
}

export interface Reserva {
  id: number;
  nombreIglesia: string;
  nombreContacto: string;
  telefonoContacto: string;
  emailContacto: string | null;
  fechaInicio: string;
  fechaFin: string;
  cantPersonas: number;
  observaciones: string | null;
  estado: EstadoReserva;
  motivoEstado: string | null;
  habitaciones: ReservaHabitacion[];
  comidas: ReservaComida[];
  costos: CostosReserva;
  fechaCreacion: string;
  fechaModificacion: string;
}

/** Resumen de reserva que devuelven conflictos, aprobar y los 409. */
export interface ResumenReserva {
  id: number;
  nombreIglesia: string;
  fechaInicio: string;
  fechaFin: string;
  estado: EstadoReserva;
}

export interface ComidaAsignada {
  fecha: string;
  tipoMenu: TipoMenu;
  ordenDia: number;
  comidaId: number;
}

export interface DatosReserva {
  nombreIglesia: string;
  nombreContacto: string;
  telefonoContacto: string;
  emailContacto?: string | null;
  fechaInicio: string;
  fechaFin: string;
  cantPersonas: number;
  observaciones?: string | null;
  habitacionesIds?: number[];
  comidasAsignadas?: ComidaAsignada[];
}

export interface RespuestaAprobar {
  reserva: Reserva;
  rechazadas: number[];
  pendientesBloqueadas: ResumenReserva[];
}

export type AccionHistorial =
  | "crear"
  | "actualizar"
  | "eliminar"
  | "decision_precio";

export type EntidadHistorial =
  | "comida"
  | "habitacion"
  | "reservacion"
  | "reserva_habitacion"
  | "reserva_comida"
  | "usuario";

export interface CambioHistorial {
  id: number;
  entidad: EntidadHistorial;
  entidadId: number;
  reservacionId?: number | null;
  accion: AccionHistorial;
  cambios: Record<string, { antes: unknown; despues: unknown }> | null;
  actorId: number | null;
  actorEmail: string | null;
  motivo: string | null;
  fecha: string;
}

export interface RegistroAuditoria {
  id: number;
  accion: string;
  recurso: string | null;
  payload: Record<string, unknown> | null;
  actorId: number | null;
  actorEmail: string | null;
  actorRol: string | null;
  ip: string | null;
  userAgent: string | null;
  fecha: string;
}

export type OpcionPrecio = "nuevo" | "anterior";

export interface ReservaAfectada {
  reservacionId: number;
  nombreIglesia: string;
  fechaInicio: string;
  fechaFin: string;
  estado: EstadoReserva;
  preciosEnReserva: number[];
  precioNuevo: number;
}

export interface DecisionPrecio {
  reservacionId: number;
  precio: OpcionPrecio;
}

export interface CambioPrecio {
  fecha: string;
  precioAnterior: number | null;
  precioNuevo: number;
  actorEmail: string | null;
  motivo: string | null;
}

/* ------------------------------------------------ endpoints públicos */

export type ModoCoincidencias = "permitir" | "bloquear_aprobadas" | "bloquear_todas";

/** Proveedores de CAPTCHA que admite la API. */
export type ProveedorCaptcha = "turnstile" | "recaptcha" | "hcaptcha";

export interface ConfiguracionPublica {
  campamento: {
    nombre: string;
    direccion: string | null;
    telefono: string | null;
    email: string | null;
  };
  personasMinimas: number;
  capacidadMaximaTotal: number | null;
  solicitudPublicaHabilitada: boolean;
  disponibilidadPublica: boolean;
  preciosPublicos: boolean;
  coincidencias: { modo: ModoCoincidencias; descripcion: string };
  /**
   * CAPTCHA de la solicitud pública. `proveedor` se tipa como `string` por si la
   * API añade uno que este frontend aún no conoce: el formulario lo trata como no disponible.
   */
  captcha: { activo: boolean; proveedor: ProveedorCaptcha | (string & {}) | null; clavePublica: string | null };
  maxDiasConsulta: number;
}

export interface HabitacionPublica {
  id: number;
  nombre: string;
  descripcion: string | null;
  capacidadMax: number;
  aireAcondicionado: boolean;
  /** Solo si los precios son públicos. */
  precioNoche?: number;
}

export interface ComidaPublica {
  id: number;
  tipoMenu: TipoMenu;
  numeroItem: number;
  nombre: string;
  descripcion: string | null;
  precioPersona?: number;
}

export interface CatalogoPublico {
  preciosPublicos: boolean;
  habitaciones: HabitacionPublica[];
  comidas: ComidaPublica[];
}

export interface DisponibilidadPublica {
  fechaInicio: string;
  fechaFin: string;
  disponible: boolean;
  diasOcupados: string[];
  /** Solo con la regla `bloquear_todas`. */
  diasConSolicitudes?: string[];
  regla: ModoCoincidencias;
  descripcionRegla: string;
}

export interface CalendarioPublico {
  mes: string;
  diasOcupados: string[];
  diasConSolicitudes?: string[];
  regla: ModoCoincidencias;
  descripcionRegla: string;
}

export interface DatosSolicitudPublica extends DatosReserva {
  /** Campo trampa: debe llegar vacío. */
  sitioWeb: string;
  captchaToken?: string | null;
}

export interface RespuestaSolicitudPublica {
  codigo: string;
  fechaInicio: string;
  fechaFin: string;
  cantPersonas: number;
  estado: string;
  mensaje: string;
  costosEstimados?: { noches: number; habitaciones: number; comidas: number; total: number };
  disponibilidad?: { fechasLibres: boolean; aviso: string };
}

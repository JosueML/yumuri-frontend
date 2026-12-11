import type { ClienteApi } from "./cliente";
import type {
  CalendarioPublico,
  CambioHistorial,
  CambioPrecio,
  CatalogoPublico,
  ConfiguracionPublica,
  Comida,
  DatosReserva,
  DatosSolicitudPublica,
  DecisionPrecio,
  DisponibilidadPublica,
  EntidadHistorial,
  Habitacion,
  OpcionPrecio,
  RegistroAuditoria,
  Reserva,
  ReservaAfectada,
  RespuestaAprobar,
  RespuestaLogin,
  RespuestaSolicitudPublica,
  ResumenReserva,
  Rol,
  TipoMenu,
  Usuario,
} from "./tipos";

/** Funciones tipadas para cada endpoint de la API (ver ENDPOINTS.md). */

export interface CamposDecisionPrecio {
  decisionesPrecio?: DecisionPrecio[];
  aplicarPrecioATodas?: OpcionPrecio;
}

export interface DatosComida {
  tipoMenu: TipoMenu;
  nombre: string;
  descripcion?: string;
  precioActual: number;
  activo?: boolean;
}

export interface DatosHabitacion {
  nombre: string;
  capacidadMax: number;
  aireAcondicionado?: boolean;
  descripcion?: string;
  precioActual: number;
  activo?: boolean;
}

export interface DatosUsuario {
  email: string;
  password: string;
  nombre?: string;
  rol: Rol;
}

const id = (n: number) => encodeURIComponent(String(n));

export const authApi = {
  login: (c: ClienteApi, email: string, password: string) =>
    c.post<RespuestaLogin>("/auth/login", { email, password }),
  yo: (c: ClienteApi) => c.get<Usuario>("/auth/me"),
  cambiarPassword: (
    c: ClienteApi,
    passwordActual: string,
    passwordNueva: string,
  ) => c.patch<null>("/auth/me/password", { passwordActual, passwordNueva }),
};

export const reservasApi = {
  listar: (c: ClienteApi) => c.get<Reserva[]>("/reservaciones"),
  obtener: (c: ClienteApi, reservaId: number) =>
    c.get<Reserva>(`/reservaciones/${id(reservaId)}`),
  crear: (c: ClienteApi, datos: DatosReserva) =>
    c.post<Reserva>("/reservaciones", datos),
  actualizar: (c: ClienteApi, reservaId: number, datos: Partial<DatosReserva>) =>
    c.patch<Reserva>(`/reservaciones/${id(reservaId)}`, datos),
  eliminar: (c: ClienteApi, reservaId: number) =>
    c.delete<{ deleted: boolean }>(`/reservaciones/${id(reservaId)}`),
  conflictos: (c: ClienteApi, reservaId: number) =>
    c.get<ResumenReserva[]>(`/reservaciones/${id(reservaId)}/conflictos`),
  historial: (c: ClienteApi, reservaId: number) =>
    c.get<CambioHistorial[]>(`/reservaciones/${id(reservaId)}/historial`),
  aprobar: (
    c: ClienteApi,
    reservaId: number,
    datos: { rechazarIds?: number[]; motivoRechazo?: string } = {},
  ) => c.post<RespuestaAprobar>(`/reservaciones/${id(reservaId)}/aprobar`, datos),
  rechazar: (c: ClienteApi, reservaId: number, motivo: string) =>
    c.post<Reserva>(`/reservaciones/${id(reservaId)}/rechazar`, { motivo }),
  cancelar: (c: ClienteApi, reservaId: number, motivo: string) =>
    c.post<Reserva>(`/reservaciones/${id(reservaId)}/cancelar`, { motivo }),
  finalizar: (c: ClienteApi, reservaId: number) =>
    c.post<Reserva>(`/reservaciones/${id(reservaId)}/finalizar`),
};

function catalogo<T, D>(base: "/comidas" | "/habitaciones") {
  return {
    listar: (c: ClienteApi) => c.get<T[]>(base),
    obtener: (c: ClienteApi, itemId: number) => c.get<T>(`${base}/${id(itemId)}`),
    crear: (c: ClienteApi, datos: D) => c.post<T>(base, datos),
    actualizar: (
      c: ClienteApi,
      itemId: number,
      datos: Partial<D> & CamposDecisionPrecio,
    ) => c.patch<T>(`${base}/${id(itemId)}`, datos),
    eliminar: (c: ClienteApi, itemId: number) =>
      c.delete<{ deleted: boolean }>(`${base}/${id(itemId)}`),
    reservasAfectadas: (c: ClienteApi, itemId: number, precio: number) =>
      c.get<ReservaAfectada[]>(`${base}/${id(itemId)}/reservas-afectadas`, {
        precio,
      }),
    historialPrecios: (c: ClienteApi, itemId: number) =>
      c.get<CambioPrecio[]>(`${base}/${id(itemId)}/historial-precios`),
  };
}

export const comidasApi = catalogo<Comida, DatosComida>("/comidas");
export const habitacionesApi = catalogo<Habitacion, DatosHabitacion>(
  "/habitaciones",
);

export const usuariosApi = {
  listar: (c: ClienteApi) => c.get<Usuario[]>("/usuarios"),
  obtener: (c: ClienteApi, usuarioId: number) =>
    c.get<Usuario>(`/usuarios/${id(usuarioId)}`),
  crear: (c: ClienteApi, datos: DatosUsuario) =>
    c.post<Usuario>("/usuarios", datos),
  actualizar: (
    c: ClienteApi,
    usuarioId: number,
    datos: Partial<DatosUsuario>,
  ) => c.patch<Usuario>(`/usuarios/${id(usuarioId)}`, datos),
  eliminar: (c: ClienteApi, usuarioId: number) =>
    c.delete<{ deleted: boolean }>(`/usuarios/${id(usuarioId)}`),
};

export const historialApi = {
  listar: (
    c: ClienteApi,
    filtro: { entidad?: EntidadHistorial; entidadId?: number } = {},
  ) => c.get<CambioHistorial[]>("/historial", filtro),
};

export const auditoriaApi = {
  listar: (c: ClienteApi) => c.get<RegistroAuditoria[]>("/auditoria"),
};

/** Endpoints públicos: sin sesión (ver ENDPOINTS.md, sección 9). */
export const publicoApi = {
  configuracion: (c: ClienteApi) => c.get<ConfiguracionPublica>("/publico/configuracion"),
  catalogo: (c: ClienteApi) => c.get<CatalogoPublico>("/publico/catalogo"),
  disponibilidad: (c: ClienteApi, fechaInicio: string, fechaFin: string) =>
    c.get<DisponibilidadPublica>("/publico/disponibilidad", { fechaInicio, fechaFin }),
  calendario: (c: ClienteApi, mes: string) => c.get<CalendarioPublico>("/publico/calendario", { mes }),
  solicitar: (c: ClienteApi, datos: DatosSolicitudPublica) =>
    c.post<RespuestaSolicitudPublica>("/publico/solicitudes", datos),
};

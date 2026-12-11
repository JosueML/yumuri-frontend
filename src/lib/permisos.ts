import type { Rol } from "./api/tipos";

/**
 * Permisos por rol, según la tabla del README del backend. La API los vuelve a
 * comprobar siempre: esto solo decide qué se muestra y qué rutas se protegen.
 */
export const PERMISOS = {
  verReservas: ["admin", "staff", "viewer"],
  gestionarReservas: ["admin", "staff"],
  verHistorialReserva: ["admin", "staff"],
  eliminarReservas: ["admin"],
  verCatalogo: ["admin", "staff", "viewer"],
  gestionarCatalogo: ["admin"],
  gestionarUsuarios: ["admin"],
  verHistorialGeneral: ["admin"],
  verAuditoria: ["admin"],
} as const satisfies Record<string, readonly Rol[]>;

export type Permiso = keyof typeof PERMISOS;

export function puede(rol: Rol, permiso: Permiso): boolean {
  return (PERMISOS[permiso] as readonly Rol[]).includes(rol);
}

export const NOMBRE_ROL: Record<Rol, string> = {
  admin: "Administrador",
  staff: "Personal",
  viewer: "Consulta",
};

export const DESCRIPCION_ROL: Record<Rol, string> = {
  admin: "Gestiona reservas, catálogo, usuarios y auditoría.",
  staff: "Crea y gestiona reservas.",
  viewer: "Solo puede consultar.",
};

export type IconoNav =
  | "inicio"
  | "reservas"
  | "nueva"
  | "calendario"
  | "comidas"
  | "habitaciones"
  | "usuarios"
  | "historial"
  | "auditoria";

export interface ElementoNav {
  href: string;
  etiqueta: string;
  icono: IconoNav;
  permiso?: Permiso;
}

export interface SeccionNav {
  titulo: string;
  elementos: ElementoNav[];
}

export const NAVEGACION: SeccionNav[] = [
  {
    titulo: "Operación",
    elementos: [
      { href: "/", etiqueta: "Inicio", icono: "inicio" },
      { href: "/reservas", etiqueta: "Reservas", icono: "reservas", permiso: "verReservas" },
      { href: "/reservas/nueva", etiqueta: "Nueva reserva", icono: "nueva", permiso: "gestionarReservas" },
      { href: "/calendario", etiqueta: "Calendario", icono: "calendario", permiso: "verReservas" },
    ],
  },
  {
    titulo: "Catálogo",
    elementos: [
      { href: "/comidas", etiqueta: "Comidas", icono: "comidas", permiso: "verCatalogo" },
      { href: "/habitaciones", etiqueta: "Habitaciones", icono: "habitaciones", permiso: "verCatalogo" },
    ],
  },
  {
    titulo: "Administración",
    elementos: [
      { href: "/usuarios", etiqueta: "Usuarios", icono: "usuarios", permiso: "gestionarUsuarios" },
      { href: "/historial", etiqueta: "Historial", icono: "historial", permiso: "verHistorialGeneral" },
      { href: "/auditoria", etiqueta: "Auditoría", icono: "auditoria", permiso: "verAuditoria" },
    ],
  },
];

/** Navegación visible para un rol (las secciones vacías se omiten). */
export function navegacionPara(rol: Rol): SeccionNav[] {
  return NAVEGACION.map((seccion) => ({
    ...seccion,
    elementos: seccion.elementos.filter(
      (e) => !e.permiso || puede(rol, e.permiso),
    ),
  })).filter((seccion) => seccion.elementos.length > 0);
}

/** Si una ruta del menú está activa para el pathname actual. */
export function rutaActiva(href: string, pathname: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/reservas") {
    return pathname === "/reservas" ||
      (pathname.startsWith("/reservas/") && !pathname.startsWith("/reservas/nueva"));
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

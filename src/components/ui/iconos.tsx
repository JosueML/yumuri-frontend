import type { SVGProps } from "react";

/** Iconos de trazo (24×24) propios, sin dependencias. Decorativos salvo que se indique `aria-label`. */
type PropsIcono = SVGProps<SVGSVGElement>;

function Base({ children, ...props }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={props["aria-label"] ? undefined : true}
      width={20}
      height={20}
      {...props}
    >
      {children}
    </svg>
  );
}

export const IconoInicio = (p: PropsIcono) => (
  <Base {...p}>
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5 9.5V21h14V9.5" />
    <path d="M10 21v-6h4v6" />
  </Base>
);
export const IconoReservas = (p: PropsIcono) => (
  <Base {...p}>
    <rect x="4" y="3" width="16" height="18" rx="2" />
    <path d="M8 8h8M8 12h8M8 16h5" />
  </Base>
);
export const IconoMas = (p: PropsIcono) => (
  <Base {...p}>
    <path d="M12 5v14M5 12h14" />
  </Base>
);
export const IconoCalendario = (p: PropsIcono) => (
  <Base {...p}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </Base>
);
export const IconoComidas = (p: PropsIcono) => (
  <Base {...p}>
    <path d="M7 3v8a2 2 0 0 0 2 2v8M5 3v6M9 3v6" />
    <path d="M17 21V3c-2 1.5-3 4-3 7v3h3" />
  </Base>
);
export const IconoHabitaciones = (p: PropsIcono) => (
  <Base {...p}>
    <path d="M3 20V8l9-5 9 5v12" />
    <path d="M3 20h18M9 20v-6h6v6" />
  </Base>
);
export const IconoUsuarios = (p: PropsIcono) => (
  <Base {...p}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5" />
    <path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.7 3 2.4 3.5 5.2" />
  </Base>
);
export const IconoHistorial = (p: PropsIcono) => (
  <Base {...p}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5M12 7v5l3 2" />
  </Base>
);
export const IconoAuditoria = (p: PropsIcono) => (
  <Base {...p}>
    <path d="M12 3 4 6v6c0 4.5 3.4 8.2 8 9 4.6-.8 8-4.5 8-9V6l-8-3Z" />
    <path d="m9 12 2 2 4-4" />
  </Base>
);
export const IconoPerfil = (p: PropsIcono) => (
  <Base {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c1-4 4.2-6 8-6s7 2 8 6" />
  </Base>
);
export const IconoSalir = (p: PropsIcono) => (
  <Base {...p}>
    <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
    <path d="M10 16l-4-4 4-4M6 12h10" />
  </Base>
);
export const IconoMenu = (p: PropsIcono) => (
  <Base {...p}>
    <path d="M4 6h16M4 12h16M4 18h16" />
  </Base>
);
export const IconoCerrar = (p: PropsIcono) => (
  <Base {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Base>
);
export const IconoAlerta = (p: PropsIcono) => (
  <Base {...p}>
    <path d="M12 3 2 20h20L12 3Z" />
    <path d="M12 10v4M12 17h.01" />
  </Base>
);
export const IconoInfo = (p: PropsIcono) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </Base>
);
export const IconoCheck = (p: PropsIcono) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m8 12 3 3 5-6" />
  </Base>
);
export const IconoCandado = (p: PropsIcono) => (
  <Base {...p}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </Base>
);
export const IconoFlechaIzq = (p: PropsIcono) => (
  <Base {...p}>
    <path d="M15 18l-6-6 6-6" />
  </Base>
);
export const IconoFlechaDer = (p: PropsIcono) => (
  <Base {...p}>
    <path d="M9 18l6-6-6-6" />
  </Base>
);
export const IconoLapiz = (p: PropsIcono) => (
  <Base {...p}>
    <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
    <path d="M13.5 6.5l4 4" />
  </Base>
);
export const IconoPapelera = (p: PropsIcono) => (
  <Base {...p}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </Base>
);
export const IconoBuscar = (p: PropsIcono) => (
  <Base {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-4-4" />
  </Base>
);
export const IconoPersonas = (p: PropsIcono) => (
  <Base {...p}>
    <circle cx="8" cy="9" r="3" />
    <circle cx="17" cy="9" r="2.5" />
    <path d="M2.5 19c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8M14.5 14.6c2.6-.4 5.6.8 6.5 4.4" />
  </Base>
);
export const IconoTelefono = (p: PropsIcono) => (
  <Base {...p}>
    <path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z" />
  </Base>
);
export const IconoCorreo = (p: PropsIcono) => (
  <Base {...p}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </Base>
);
export const IconoHoja = (p: PropsIcono) => (
  <Base {...p}>
    <path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15Z" />
    <path d="M5 19 13 11" />
  </Base>
);

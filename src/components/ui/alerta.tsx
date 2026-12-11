import type { ReactNode } from "react";
import { cn } from "./cn";
import { IconoAlerta, IconoCheck, IconoInfo } from "./iconos";

type TipoAlerta = "error" | "aviso" | "info" | "exito";

const ESTILOS: Record<TipoAlerta, string> = {
  error: "bg-rose-50 text-rose-900 ring-rose-200",
  aviso: "bg-amber-50 text-amber-950 ring-amber-200",
  info: "bg-sky-50 text-sky-950 ring-sky-200",
  exito: "bg-marca-50 text-marca-900 ring-marca-200",
};

const ICONOS: Record<TipoAlerta, ReactNode> = {
  error: <IconoAlerta className="text-rose-600" />,
  aviso: <IconoAlerta className="text-amber-600" />,
  info: <IconoInfo className="text-sky-600" />,
  exito: <IconoCheck className="text-marca-600" />,
};

interface PropsAlerta {
  tipo?: TipoAlerta;
  titulo?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** Mensaje destacado. Los errores se anuncian a lectores de pantalla (role=alert). */
export function Alerta({ tipo = "info", titulo, children, className }: PropsAlerta) {
  return (
    <div
      role={tipo === "error" ? "alert" : "status"}
      className={cn("flex gap-3 rounded-lg p-3.5 text-sm ring-1 ring-inset", ESTILOS[tipo], className)}
    >
      <span className="mt-0.5 shrink-0">{ICONOS[tipo]}</span>
      <div className="min-w-0 space-y-1">
        {titulo && <p className="font-semibold">{titulo}</p>}
        {children && <div className="leading-relaxed">{children}</div>}
      </div>
    </div>
  );
}

/** Lista de mensajes de la API (las validaciones pueden venir varias). */
export function ErroresApi({
  mensajes,
  titulo = "No se pudo completar la operación",
}: {
  mensajes: string[];
  titulo?: string;
}) {
  if (mensajes.length === 0) return null;
  return (
    <Alerta tipo="error" titulo={titulo}>
      {mensajes.length === 1 ? (
        <p>{mensajes[0]}</p>
      ) : (
        <ul className="list-disc space-y-0.5 pl-4">
          {mensajes.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
    </Alerta>
  );
}

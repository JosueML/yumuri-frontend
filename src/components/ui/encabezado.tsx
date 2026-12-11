import Link from "next/link";
import type { ReactNode } from "react";
import { IconoFlechaIzq } from "./iconos";

export function EncabezadoPagina({
  titulo,
  descripcion,
  acciones,
  volver,
  etiqueta,
}: {
  titulo: ReactNode;
  descripcion?: ReactNode;
  acciones?: ReactNode;
  volver?: { href: string; texto: string };
  /** Contenido junto al título (p. ej. una insignia de estado). */
  etiqueta?: ReactNode;
}) {
  return (
    <header className="mb-6 space-y-3">
      {volver && (
        <Link
          href={volver.href}
          className="inline-flex items-center gap-1 text-sm font-medium text-stone-500 hover:text-stone-800"
        >
          <IconoFlechaIzq width={16} height={16} />
          {volver.texto}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-stone-900 text-balance">
              {titulo}
            </h1>
            {etiqueta}
          </div>
          {descripcion && (
            <p className="max-w-2xl text-sm text-stone-600">{descripcion}</p>
          )}
        </div>
        {acciones && (
          <div className="flex flex-wrap items-center gap-2">{acciones}</div>
        )}
      </div>
    </header>
  );
}

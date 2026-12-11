import type { ReactNode } from "react";
import { cn } from "./cn";

export function EstadoVacio({
  icono,
  titulo,
  descripcion,
  accion,
  className,
  nivel = 2,
}: {
  /** Nivel del encabezado: 1 cuando el estado ocupa la página entera (403, 404, error). */
  nivel?: 1 | 2 | 3;
  icono?: ReactNode;
  titulo: string;
  descripcion?: ReactNode;
  accion?: ReactNode;
  className?: string;
}) {
  const Encabezado = `h${nivel}` as const;
  return (
    <div
      className={cn(
        "flex flex-col items-center px-6 py-12 text-center",
        className,
      )}
    >
      {icono && (
        <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-marca-50 text-marca-700">
          {icono}
        </div>
      )}
      <Encabezado className="text-base font-semibold text-stone-900">{titulo}</Encabezado>
      {descripcion && (
        <p className="mt-1 max-w-sm text-sm text-stone-500">{descripcion}</p>
      )}
      {accion && <div className="mt-5">{accion}</div>}
    </div>
  );
}

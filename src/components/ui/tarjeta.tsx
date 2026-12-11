import type { ReactNode } from "react";
import { cn } from "./cn";

export function Tarjeta({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-xl bg-white shadow-sm ring-1 ring-stone-200/80",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function CabeceraTarjeta({
  titulo,
  descripcion,
  acciones,
  id,
}: {
  titulo: ReactNode;
  descripcion?: ReactNode;
  acciones?: ReactNode;
  id?: string;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 px-4 py-3.5 sm:px-5">
      <div className="min-w-0">
        <h2 id={id} className="text-base font-semibold text-stone-900">
          {titulo}
        </h2>
        {descripcion && (
          <p className="mt-0.5 text-sm text-stone-500">{descripcion}</p>
        )}
      </div>
      {acciones && <div className="flex items-center gap-2">{acciones}</div>}
    </div>
  );
}

import type { CambioPrecio } from "@/lib/api/tipos";
import { formatearDinero, formatearFechaHora } from "@/lib/formato";
import { cn } from "../ui/cn";
import { CabeceraTarjeta, Tarjeta } from "../ui/tarjeta";

/** Línea de tiempo de precios, del más reciente al más antiguo. */
export function HistorialPrecios({ cambios, unidad }: { cambios: CambioPrecio[]; unidad: string }) {
  const lista = [...cambios].reverse();
  return (
    <Tarjeta>
      <CabeceraTarjeta titulo="Historial de precios" descripcion={`Precio ${unidad}`} />
      {lista.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-stone-500 sm:px-5">Aún no hay cambios registrados.</p>
      ) : (
        <ol className="px-4 py-3 sm:px-5" aria-label="Cambios de precio">
          {lista.map((c, i) => {
            const sube = c.precioAnterior !== null && c.precioNuevo > c.precioAnterior;
            const baja = c.precioAnterior !== null && c.precioNuevo < c.precioAnterior;
            return (
              <li key={`${c.fecha}-${i}`} className="relative pb-4 pl-6 last:pb-1">
                {i < lista.length - 1 && (
                  <span className="absolute top-3 bottom-0 left-[5px] w-px bg-stone-200" aria-hidden />
                )}
                <span
                  className={cn(
                    "absolute top-1.5 left-0 size-[11px] rounded-full ring-2 ring-white",
                    i === 0 ? "bg-marca-600" : "bg-stone-300",
                  )}
                  aria-hidden
                />
                <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  {c.precioAnterior === null ? (
                    <span className="font-semibold text-stone-900 tabular">
                      {formatearDinero(c.precioNuevo)} <span className="font-normal text-stone-500">· precio inicial</span>
                    </span>
                  ) : (
                    <>
                      <span className="text-stone-500 line-through tabular">{formatearDinero(c.precioAnterior)}</span>
                      <span aria-label="pasa a">→</span>
                      <span className="font-semibold text-stone-900 tabular">{formatearDinero(c.precioNuevo)}</span>
                      {(sube || baja) && (
                        <span className={cn("text-xs font-medium", sube ? "text-rose-700" : "text-marca-700")}>
                          {sube ? "sube" : "baja"} {formatearDinero(Math.abs(c.precioNuevo - c.precioAnterior!))}
                        </span>
                      )}
                    </>
                  )}
                </p>
                <p className="mt-0.5 text-xs text-stone-500">
                  {formatearFechaHora(c.fecha)}
                  {c.actorEmail && <> · {c.actorEmail}</>}
                </p>
                {c.motivo && <p className="mt-1 text-xs text-stone-600">{c.motivo}</p>}
              </li>
            );
          })}
        </ol>
      )}
    </Tarjeta>
  );
}

import Link from "next/link";
import type { CambioHistorial } from "@/lib/api/tipos";
import { formatearFechaHora } from "@/lib/formato";
import { NOMBRE_ACCION, NOMBRE_ENTIDAD, cambiosLegibles, enlaceCambio, resumenLinea } from "@/lib/historial";
import { cn } from "../ui/cn";

const COLOR_ACCION = {
  crear: "bg-marca-500",
  actualizar: "bg-sky-500",
  eliminar: "bg-rose-500",
  decision_precio: "bg-amber-500",
} as const;

/** Línea de tiempo de cambios (historial de una reserva o general). */
export function ListaCambios({
  cambios,
  mostrarEntidad = true,
  enlazar = false,
  visibles = 10,
}: {
  cambios: CambioHistorial[];
  mostrarEntidad?: boolean;
  /** Enlaza cada cambio con la página de lo afectado (historial general). */
  enlazar?: boolean;
  /** Cuántos se muestran antes de «Ver más». */
  visibles?: number;
}) {
  const primeros = cambios.slice(0, visibles);
  const resto = cambios.slice(visibles);
  return (
    <>
      <Linea cambios={primeros} mostrarEntidad={mostrarEntidad} enlazar={enlazar} />
      {resto.length > 0 && (
        <details className="group mt-5">
          <summary className="cursor-pointer text-sm font-medium text-marca-700 hover:underline group-open:mb-5">
            Ver {resto.length} {resto.length === 1 ? "cambio anterior" : "cambios anteriores"}
          </summary>
          <Linea cambios={resto} mostrarEntidad={mostrarEntidad} enlazar={enlazar} />
        </details>
      )}
    </>
  );
}

function Linea({ cambios, mostrarEntidad, enlazar }: { cambios: CambioHistorial[]; mostrarEntidad: boolean; enlazar: boolean }) {
  return (
    <ol className="relative space-y-5 border-l border-stone-200 pl-5">
      {cambios.map((c) => {
        const resumen = resumenLinea(c);
        const detalle = resumen ? [] : cambiosLegibles(c);
        const enlace = enlazar ? enlaceCambio(c) : null;
        const entidad = `${NOMBRE_ENTIDAD[c.entidad] ?? c.entidad} #${c.entidadId}`;
        return (
          <li key={c.id} className="relative">
            <span aria-hidden className={cn("absolute top-1.5 -left-[25.5px] size-2.5 rounded-full ring-4 ring-white", COLOR_ACCION[c.accion] ?? "bg-stone-400")} />
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <p className="text-sm font-medium text-stone-900">
                {NOMBRE_ACCION[c.accion] ?? c.accion}
                {mostrarEntidad && (
                  <span className="font-normal text-stone-600">
                    {" · "}
                    {enlace ? (
                      <Link href={enlace} className="text-marca-700 underline-offset-2 hover:underline">
                        {entidad}
                      </Link>
                    ) : (
                      entidad
                    )}
                    {enlazar && c.reservacionId && c.entidad !== "reservacion" && (
                      <span className="text-stone-500"> de la reserva #{c.reservacionId}</span>
                    )}
                  </span>
                )}
              </p>
              <time dateTime={c.fecha} className="text-xs text-stone-500">
                {formatearFechaHora(c.fecha)}
              </time>
            </div>
            <p className="text-xs text-stone-500">{c.actorEmail ?? "Sistema"}</p>
            {c.motivo && <p className="mt-1 text-sm text-stone-700">{c.motivo}</p>}
            {resumen && <p className="mt-1 text-sm text-stone-700">{resumen}</p>}
            {detalle.length > 0 && (
              <dl className="mt-2 grid gap-1 rounded-lg bg-stone-50 p-2.5 text-xs">
                {detalle.map((d) => (
                  <div key={d.campo} className="grid grid-cols-[minmax(6rem,auto)_1fr] gap-2">
                    <dt className="text-stone-500">{d.campo}</dt>
                    <dd className="break-words text-stone-800">
                      {c.accion === "actualizar" || c.accion === "decision_precio" ? (
                        <>
                          <span className="text-stone-500 line-through decoration-stone-300">{d.antes}</span>
                          {" → "}
                          <span className="font-medium">{d.despues}</span>
                        </>
                      ) : (
                        c.accion === "eliminar" ? d.antes : d.despues
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        );
      })}
    </ol>
  );
}

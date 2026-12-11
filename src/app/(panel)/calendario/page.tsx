import type { Metadata } from "next";
import Link from "next/link";
import { InsigniaEstado } from "@/components/reservas/insignia-estado";
import { clasesBoton } from "@/components/ui/boton";
import { cn } from "@/components/ui/cn";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { EstadoVacio } from "@/components/ui/estado-vacio";
import { IconoCalendario, IconoFlechaDer, IconoFlechaIzq } from "@/components/ui/iconos";
import { CabeceraTarjeta, Tarjeta } from "@/components/ui/tarjeta";
import { cargar } from "@/lib/acciones";
import { reservasApi } from "@/lib/api/endpoints";
import type { EstadoReserva } from "@/lib/api/tipos";
import { esMesValido, hoy, mesDe, sumarMeses } from "@/lib/fechas";
import { formatearFecha, plural } from "@/lib/formato";
import { PERMISOS } from "@/lib/permisos";
import { reservasDelMes, semanasDelMes } from "@/lib/reservas/calendario";
import { NOMBRE_ESTADO } from "@/lib/reservas/estados";
import { exigirRol } from "@/lib/sesion";

export const metadata: Metadata = { title: "Calendario" };

const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

/** Aprobadas y finalizadas ocupan (sólido); las pendientes son solicitudes (rayado). */
const BARRA: Record<EstadoReserva, string> = {
  A: "bg-marca-700 text-white",
  F: "bg-sky-700 text-white",
  P: "bg-amber-50 text-amber-950 ring-1 ring-inset ring-amber-400 border-dashed [background-image:repeating-linear-gradient(135deg,transparent_0_6px,rgb(251_191_36/0.25)_6px_9px)]",
  R: "",
  C: "",
};
const PUNTO: Record<EstadoReserva, string> = { A: "bg-marca-700", F: "bg-sky-700", P: "bg-amber-400", R: "", C: "" };

const nombreMes = (mes: string) =>
  new Intl.DateTimeFormat("es", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${mes}-01T00:00:00Z`));

export default async function Calendario({ searchParams }: PageProps<"/calendario">) {
  await exigirRol(PERMISOS.verReservas);
  const diaHoy = hoy();
  const { mes: param } = await searchParams;
  const mes = typeof param === "string" && esMesValido(param) ? param : mesDe(diaHoy);
  const reservas = await cargar(reservasApi.listar);
  const semanas = semanasDelMes(mes, reservas);
  const delMes = reservasDelMes(mes, reservas);
  const titulo = nombreMes(mes);

  return (
    <>
      <EncabezadoPagina
        titulo="Calendario"
        descripcion="Ocupación del campamento por noches. La noche del día de salida queda libre."
      />

      <Tarjeta className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-4 py-3 sm:px-5">
          <h2 className="text-lg font-semibold text-stone-900 first-letter:uppercase" aria-live="polite">{titulo}</h2>
          <nav className="flex items-center gap-1" aria-label="Cambiar de mes">
            <Link href={`/calendario?mes=${sumarMeses(mes, -1)}`} className={clasesBoton("secundario", "sm")} aria-label="Mes anterior">
              <IconoFlechaIzq width={16} height={16} />
            </Link>
            {mes !== mesDe(diaHoy) && (
              <Link href="/calendario" className={clasesBoton("secundario", "sm")}>Hoy</Link>
            )}
            <Link href={`/calendario?mes=${sumarMeses(mes, 1)}`} className={clasesBoton("secundario", "sm")} aria-label="Mes siguiente">
              <IconoFlechaDer width={16} height={16} />
            </Link>
          </nav>
        </div>

        <ul className="flex flex-wrap gap-x-5 gap-y-2 px-4 py-3 text-xs text-stone-600 sm:px-5" aria-label="Leyenda">
          <li className="flex items-center gap-2"><span className="h-3 w-5 rounded bg-marca-700" /> Aprobada (ocupa la fecha)</li>
          <li className="flex items-center gap-2"><span className="h-3 w-5 rounded bg-sky-700" /> Finalizada</li>
          <li className="flex items-center gap-2"><span className={cn("h-3 w-5 rounded", BARRA.P)} /> Pendiente (solicitud, no ocupa)</li>
        </ul>

        <div className="overflow-hidden border-t border-stone-100">
          <table className="w-full table-fixed border-collapse text-sm">
            <caption className="sr-only">Calendario de {titulo}</caption>
            <thead>
              <tr>
                {DIAS.map((d) => (
                  <th key={d} scope="col" className="py-2 text-center text-xs font-medium text-stone-500">{d}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {semanas.map((semana) => (
                <tr key={semana[0].fecha}>
                  {semana.map((dia) => {
                    const esHoy = dia.fecha === diaHoy;
                    const ocupada = dia.ocupacion.some((r) => r.estado !== "P");
                    return (
                      <td
                        key={dia.fecha}
                        className={cn(
                          "h-14 border border-stone-100 p-1 align-top sm:h-28",
                          !dia.delMes && "bg-stone-50/70 text-stone-400",
                          dia.delMes && ocupada && "bg-marca-50/40",
                        )}
                      >
                        <span
                          className={cn(
                            "inline-flex size-6 items-center justify-center rounded-full text-xs tabular",
                            esHoy ? "bg-marca-700 font-semibold text-white" : "text-stone-700",
                          )}
                          aria-label={esHoy ? `Hoy, ${formatearFecha(dia.fecha)}` : formatearFecha(dia.fecha)}
                        >
                          {Number(dia.fecha.slice(8))}
                        </span>
                        {/* Escritorio: barras con nombre */}
                        <ul className="mt-1 hidden space-y-0.5 sm:block">
                          {dia.ocupacion.slice(0, 3).map((r) => (
                            <li key={r.id}>
                              <Link
                                href={`/reservas/${r.id}`}
                                title={`#${r.id} ${r.nombreIglesia} · ${NOMBRE_ESTADO[r.estado]}`}
                                className={cn("block truncate rounded px-1.5 py-0.5 text-[11px] leading-tight font-medium hover:opacity-90", BARRA[r.estado])}
                              >
                                {r.fechaInicio === dia.fecha || dia.fecha.endsWith("-01") || semana[0].fecha === dia.fecha ? r.nombreIglesia : " "}
                                <span className="sr-only"> ({NOMBRE_ESTADO[r.estado]})</span>
                              </Link>
                            </li>
                          ))}
                          {dia.ocupacion.length > 3 && (
                            <li className="px-1 text-[11px] text-stone-500">+{dia.ocupacion.length - 3} más</li>
                          )}
                        </ul>
                        {/* Móvil: puntos */}
                        <span className="mt-1 flex flex-wrap gap-0.5 sm:hidden" aria-hidden>
                          {dia.ocupacion.slice(0, 4).map((r) => (
                            <span key={r.id} className={cn("size-1.5 rounded-full", PUNTO[r.estado])} />
                          ))}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Tarjeta>

      <Tarjeta>
        <CabeceraTarjeta
          titulo={`Reservas de ${titulo}`}
          descripcion={`${plural(delMes.filter((r) => r.estado !== "P").length, "aprobada o finalizada", "aprobadas o finalizadas")} · ${plural(delMes.filter((r) => r.estado === "P").length, "pendiente")}`}
        />
        {delMes.length === 0 ? (
          <EstadoVacio icono={<IconoCalendario />} titulo="Mes libre" descripcion="No hay reservas aprobadas ni solicitudes pendientes este mes." className="py-8" />
        ) : (
          <ul className="divide-y divide-stone-100">
            {delMes.map((r) => (
              <li key={r.id}>
                <Link href={`/reservas/${r.id}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-stone-50 sm:px-5">
                  <span className="flex items-center gap-3">
                    <span className={cn("h-8 w-1.5 rounded-full", PUNTO[r.estado])} aria-hidden />
                    <span>
                      <span className="block font-medium text-stone-900">{r.nombreIglesia}</span>
                      <span className="block text-sm text-stone-600 tabular">
                        {formatearFecha(r.fechaInicio)} → {formatearFecha(r.fechaFin)} · {r.cantPersonas} personas
                      </span>
                    </span>
                  </span>
                  <InsigniaEstado estado={r.estado} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </>
  );
}

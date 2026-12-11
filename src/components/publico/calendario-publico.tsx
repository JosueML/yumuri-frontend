import Link from "next/link";
import type { CalendarioPublico as DatosCalendario } from "@/lib/api/tipos";
import { mesDe, sumarMeses } from "@/lib/fechas";
import { formatearFechaLarga } from "@/lib/formato";
import { semanasCalendarioPublico, type EstadoDia } from "@/lib/publico/disponibilidad";
import { clasesBoton } from "../ui/boton";
import { cn } from "../ui/cn";
import { IconoFlechaDer, IconoFlechaIzq } from "../ui/iconos";

const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

const ESTILO: Record<EstadoDia, string> = {
  libre: "bg-white text-stone-900",
  ocupado: "bg-rose-100 text-rose-900 font-semibold",
  solicitado: "bg-amber-100 text-amber-950",
  pasado: "bg-stone-50 text-stone-400",
};

const TEXTO: Record<EstadoDia, string> = {
  libre: "libre",
  ocupado: "ocupado",
  solicitado: "con una solicitud pendiente",
  pasado: "pasado",
};

const nombreMes = (mes: string) =>
  new Intl.DateTimeFormat("es", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${mes}-01T00:00:00Z`));

/** Mes con los días ocupados (y, si la regla lo indica, los que tienen solicitudes). */
export function CalendarioPublico({
  calendario,
  hoy,
  enlaceMes,
}: {
  calendario: DatosCalendario;
  hoy: string;
  enlaceMes: (mes: string) => string;
}) {
  const semanas = semanasCalendarioPublico(calendario, hoy);
  const titulo = nombreMes(calendario.mes);
  const mesActual = mesDe(hoy);
  const conSolicitudes = calendario.diasConSolicitudes !== undefined;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-4 py-3 sm:px-5">
        <h2 className="text-lg font-semibold text-stone-900 first-letter:uppercase" aria-live="polite">
          {titulo}
        </h2>
        <nav className="flex items-center gap-1" aria-label="Cambiar de mes">
          {calendario.mes > mesActual && (
            <Link href={enlaceMes(sumarMeses(calendario.mes, -1))} scroll={false} className={clasesBoton("secundario", "sm")} aria-label="Mes anterior">
              <IconoFlechaIzq width={16} height={16} />
            </Link>
          )}
          {calendario.mes !== mesActual && (
            <Link href={enlaceMes(mesActual)} scroll={false} className={clasesBoton("secundario", "sm")}>
              Hoy
            </Link>
          )}
          <Link href={enlaceMes(sumarMeses(calendario.mes, 1))} scroll={false} className={clasesBoton("secundario", "sm")} aria-label="Mes siguiente">
            <IconoFlechaDer width={16} height={16} />
          </Link>
        </nav>
      </div>

      <table className="w-full table-fixed border-collapse text-sm">
        <caption className="sr-only">Días ocupados en {titulo}</caption>
        <thead>
          <tr>
            {DIAS.map((d) => (
              <th key={d} scope="col" className="py-2 text-xs font-medium text-stone-500">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {semanas.map((semana, i) => (
            <tr key={i}>
              {semana.map((dia, j) => (
                <td key={j} className="border border-stone-100 p-0">
                  {dia && (
                    <span
                      className={cn("flex h-11 items-center justify-center tabular sm:h-14", ESTILO[dia.estado], dia.dia === hoy && "ring-2 ring-inset ring-marca-600")}
                      title={`${formatearFechaLarga(dia.dia)}: ${TEXTO[dia.estado]}`}
                      data-dia={dia.dia}
                      data-estado={dia.estado}
                    >
                      <span aria-hidden>{dia.numero}</span>
                      <span className="sr-only">
                        {formatearFechaLarga(dia.dia)}: {TEXTO[dia.estado]}
                      </span>
                    </span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="flex flex-wrap gap-x-5 gap-y-2 px-4 py-3 text-xs text-stone-600 sm:px-5" aria-label="Leyenda">
        <li className="flex items-center gap-2"><span className="size-3 rounded-sm bg-white ring-1 ring-stone-300" /> Libre</li>
        <li className="flex items-center gap-2"><span className="size-3 rounded-sm bg-rose-200" /> Ocupado</li>
        {conSolicitudes && (
          <li className="flex items-center gap-2"><span className="size-3 rounded-sm bg-amber-200" /> Con solicitud pendiente</li>
        )}
      </ul>
      <p className="border-t border-stone-100 px-4 py-3 text-xs text-stone-500 sm:px-5">{calendario.descripcionRegla}</p>
    </div>
  );
}

import Link from "next/link";
import type { ResumenReserva } from "@/lib/api/tipos";
import { formatearFecha } from "@/lib/formato";
import { InsigniaEstado } from "./insignia-estado";

/** Fila con una reserva resumida (conflictos, ocupantes, bloqueadas). */
export function ResumenReservaEnlace({ reserva }: { reserva: ResumenReserva }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <Link href={`/reservas/${reserva.id}`} className="font-medium text-stone-900 underline decoration-stone-300 underline-offset-2 hover:decoration-stone-600">
        #{reserva.id} {reserva.nombreIglesia}
      </Link>
      <span className="text-stone-600 tabular">
        {formatearFecha(reserva.fechaInicio)} → {formatearFecha(reserva.fechaFin)}
      </span>
      <InsigniaEstado estado={reserva.estado} />
    </span>
  );
}

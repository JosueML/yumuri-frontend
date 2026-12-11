import Link from "next/link";
import type { AccesoPublico } from "@/lib/publico/accesos";
import { IconoCalendario, IconoFlechaDer } from "../ui/iconos";

/**
 * Bloque del login para quien no es del personal: las iglesias pueden
 * solicitar una reserva o consultar fechas sin cuenta. Solo muestra lo que
 * el campamento tiene activo; si no hay nada, no se pinta.
 */
export function AccesosIglesias({ accesos }: { accesos: AccesoPublico[] }) {
  const solicitar = accesos.some((a) => a.href === "/solicitar");
  const disponibilidad = accesos.some((a) => a.href === "/disponibilidad");
  if (!solicitar && !disponibilidad) return null;

  return (
    <section aria-label="Reservas para iglesias" className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
      <p className="text-sm text-stone-700">
        Las iglesias no necesitan cuenta para pedir una reserva.
      </p>
      {solicitar && (
        <Link
          href="/solicitar"
          className="flex items-center justify-between gap-3 rounded-lg bg-marca-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-marca-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca-700"
        >
          ¿Eres de una iglesia? Solicita una reserva
          <IconoFlechaDer width={16} height={16} aria-hidden />
        </Link>
      )}
      {disponibilidad && (
        <Link
          href="/disponibilidad"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-marca-800 hover:underline"
        >
          <IconoCalendario width={16} height={16} aria-hidden />
          Ver fechas disponibles
        </Link>
      )}
    </section>
  );
}

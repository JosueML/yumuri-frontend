import type { IconoNav } from "@/lib/permisos";
import {
  IconoAuditoria,
  IconoCalendario,
  IconoComidas,
  IconoHabitaciones,
  IconoHistorial,
  IconoInicio,
  IconoMas,
  IconoReservas,
  IconoUsuarios,
} from "../ui/iconos";

const ICONOS = {
  inicio: IconoInicio,
  reservas: IconoReservas,
  nueva: IconoMas,
  calendario: IconoCalendario,
  comidas: IconoComidas,
  habitaciones: IconoHabitaciones,
  usuarios: IconoUsuarios,
  historial: IconoHistorial,
  auditoria: IconoAuditoria,
} satisfies Record<IconoNav, unknown>;

export function IconoDeNav({ icono }: { icono: IconoNav }) {
  const Icono = ICONOS[icono];
  return <Icono />;
}

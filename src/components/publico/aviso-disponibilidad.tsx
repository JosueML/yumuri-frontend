import type { DisponibilidadPublica } from "@/lib/api/tipos";
import { interpretarDisponibilidad, type Tono } from "@/lib/publico/disponibilidad";
import { Alerta } from "../ui/alerta";
import { Spinner } from "../ui/boton";

// El bloqueo no es un error del formulario: se muestra como aviso (role=status), sin interrumpir.
const TIPO: Record<Tono, "exito" | "aviso" | "info"> = { libre: "exito", aviso: "info", bloqueado: "aviso" };

/** Resultado de la consulta de disponibilidad de unas fechas. */
export function AvisoDisponibilidad({
  cargando,
  disponibilidad,
}: {
  cargando: boolean;
  disponibilidad: DisponibilidadPublica | null;
}) {
  if (cargando) {
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-stone-500">
        <Spinner /> Comprobando disponibilidad…
      </p>
    );
  }
  if (!disponibilidad) {
    return (
      <p role="status" className="text-sm text-stone-500">
        No se pudo comprobar la disponibilidad ahora. Puedes enviar la solicitud y el campamento te confirmará las fechas.
      </p>
    );
  }
  const lectura = interpretarDisponibilidad(disponibilidad);
  return (
    <Alerta tipo={TIPO[lectura.tono]} titulo={lectura.titulo}>
      {lectura.detalle}
    </Alerta>
  );
}

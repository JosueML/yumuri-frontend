"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cambiarEstadoReserva, eliminarReserva } from "@/app/(panel)/reservas/acciones";
import type { AccionesReserva } from "@/lib/reservas/estados";
import { ErroresApi } from "../ui/alerta";
import { Boton, BotonEnlace } from "../ui/boton";
import { AreaTexto, Campo } from "../ui/campo";
import { Dialogo } from "../ui/dialogo";
import { IconoLapiz, IconoPapelera } from "../ui/iconos";
import { DialogoAprobar } from "./dialogo-aprobar";

type Accion = "aprobar" | "rechazar" | "cancelar" | "finalizar" | "eliminar";

const TEXTOS = {
  rechazar: {
    titulo: "Rechazar solicitud",
    descripcion: "La solicitud pasará a rechazada y ya no se podrá modificar.",
    boton: "Rechazar",
    motivo: "Motivo del rechazo",
  },
  cancelar: {
    titulo: "Cancelar reserva",
    descripcion: "La reserva quedará cancelada y sus fechas se liberarán. No se puede deshacer.",
    boton: "Cancelar reserva",
    motivo: "Motivo de la cancelación",
  },
  finalizar: {
    titulo: "Finalizar reserva",
    descripcion: "Marca la estancia como terminada. Sus datos y precios quedarán congelados.",
    boton: "Finalizar",
    motivo: "",
  },
  eliminar: {
    titulo: "Eliminar reserva",
    descripcion: "Dejará de aparecer en el panel, aunque se conserva con su historial. No se puede deshacer desde aquí.",
    boton: "Eliminar",
    motivo: "",
  },
} as const;

export function BotonesAccionesReserva({
  reservaId,
  nombreIglesia,
  acciones,
}: {
  reservaId: number;
  nombreIglesia: string;
  acciones: AccionesReserva;
}) {
  const router = useRouter();
  const [abierta, setAbierta] = useState<Accion | null>(null);
  const [motivo, setMotivo] = useState("");
  const [errores, setErrores] = useState<string[]>([]);
  const [enviando, iniciar] = useTransition();

  const abrir = (accion: Accion) => {
    setMotivo("");
    setErrores([]);
    setAbierta(accion);
  };
  const cerrar = () => setAbierta(null);

  function confirmar() {
    if (!abierta || abierta === "aprobar") return;
    setErrores([]);
    iniciar(async () => {
      if (abierta === "eliminar") {
        const r = await eliminarReserva(reservaId);
        if (!r.ok) return setErrores(r.mensajes);
        router.push("/reservas");
        return;
      }
      const r = await cambiarEstadoReserva(reservaId, abierta, motivo);
      if (!r.ok) return setErrores(r.mensajes);
      setAbierta(null);
      router.refresh();
    });
  }

  const textos = abierta && abierta !== "aprobar" ? TEXTOS[abierta] : null;
  const pideMotivo = abierta === "rechazar" || abierta === "cancelar";
  const hayAlguna = Object.entries(acciones).some(([k, v]) => k !== "verHistorial" && v);
  if (!hayAlguna) return null;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {acciones.aprobar && <Boton onClick={() => abrir("aprobar")}>Aprobar</Boton>}
        {acciones.finalizar && <Boton onClick={() => abrir("finalizar")}>Finalizar</Boton>}
        {acciones.editar && (
          <BotonEnlace href={`/reservas/${reservaId}/editar`} variante="secundario" icono={<IconoLapiz width={16} height={16} />}>
            Editar
          </BotonEnlace>
        )}
        {acciones.rechazar && <Boton variante="secundario" onClick={() => abrir("rechazar")}>Rechazar</Boton>}
        {acciones.cancelar && <Boton variante="secundario" onClick={() => abrir("cancelar")}>Cancelar reserva</Boton>}
        {acciones.eliminar && (
          <Boton variante="fantasma" onClick={() => abrir("eliminar")} icono={<IconoPapelera width={16} height={16} />} aria-label="Eliminar reserva">
            <span className="sm:hidden">Eliminar</span>
          </Boton>
        )}
      </div>

      <DialogoAprobar
        reservaId={reservaId}
        nombreIglesia={nombreIglesia}
        abierto={abierta === "aprobar"}
        onCerrar={(aprobada) => {
          setAbierta(null);
          if (aprobada) router.refresh();
        }}
      />

      <Dialogo
        abierto={!!textos}
        onCerrar={cerrar}
        bloqueado={enviando}
        titulo={textos?.titulo}
        descripcion={textos?.descripcion}
        ancho="sm"
        pie={
          <>
            <Boton variante="secundario" onClick={cerrar} disabled={enviando}>Volver</Boton>
            <Boton
              variante={abierta === "finalizar" ? "primario" : "peligro"}
              onClick={confirmar}
              cargando={enviando}
              disabled={pideMotivo && !motivo.trim()}
            >
              {textos?.boton}
            </Boton>
          </>
        }
      >
        <div className="space-y-4">
          <ErroresApi mensajes={errores} />
          {pideMotivo && textos && (
            <Campo etiqueta={textos.motivo} obligatorio ayuda="Queda guardado en la reserva y en su historial.">
              {(p) => <AreaTexto {...p} value={motivo} onChange={(e) => setMotivo(e.target.value)} autoFocus />}
            </Campo>
          )}
          {!pideMotivo && <p className="text-sm text-stone-600">Reserva de <strong>{nombreIglesia}</strong>.</p>}
        </div>
      </Dialogo>
    </>
  );
}

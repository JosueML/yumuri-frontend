"use client";

import { useEffect, useState, useTransition } from "react";
import { aprobarReserva, obtenerConflictos } from "@/app/(panel)/reservas/acciones";
import type { RespuestaAprobar, ResumenReserva } from "@/lib/api/tipos";
import type { Resultado } from "@/lib/resultado";
import { Alerta, ErroresApi } from "../ui/alerta";
import { Boton, Spinner } from "../ui/boton";
import { AreaTexto, Campo } from "../ui/campo";
import { Dialogo } from "../ui/dialogo";
import { ResumenReservaEnlace } from "./resumen-reserva-enlace";

type Fallo = Extract<Resultado<unknown>, { ok: false }>;

interface Props {
  reservaId: number;
  nombreIglesia: string;
  abierto: boolean;
  onCerrar: (aprobada: boolean) => void;
}

/**
 * Aprobar una solicitud: muestra las reservas que se cruzan, deja elegir qué
 * pendientes rechazar y explica el 409 si las fechas ya están ocupadas.
 */
export function DialogoAprobar({ reservaId, nombreIglesia, abierto, onCerrar }: Props) {
  const [conflictos, setConflictos] = useState<ResumenReserva[] | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [rechazar, setRechazar] = useState<number[]>([]);
  const [motivo, setMotivo] = useState("");
  const [fallo, setFallo] = useState<Fallo | null>(null);
  const [hecho, setHecho] = useState<RespuestaAprobar | null>(null);
  const [enviando, iniciar] = useTransition();

  useEffect(() => {
    if (!abierto) return;
    let vigente = true;
    obtenerConflictos(reservaId).then((r) => {
      if (!vigente) return;
      if (r.ok) setConflictos(r.datos);
      else setErrorCarga(r.mensaje);
    });
    return () => {
      vigente = false;
      setConflictos(null);
      setErrorCarga(null);
      setRechazar([]);
      setMotivo("");
      setFallo(null);
      setHecho(null);
    };
  }, [abierto, reservaId]);

  const pendientes = conflictos?.filter((c) => c.estado === "P") ?? [];
  const ocupantes = conflictos?.filter((c) => c.estado === "A" || c.estado === "F") ?? [];
  const cerrar = () => onCerrar(hecho !== null);

  function alternar(id: number) {
    setRechazar((actual) => (actual.includes(id) ? actual.filter((x) => x !== id) : [...actual, id]));
  }

  function aprobar() {
    setFallo(null);
    iniciar(async () => {
      const r = await aprobarReserva(reservaId, rechazar, motivo);
      if (r.ok) setHecho(r.datos);
      else setFallo(r);
    });
  }

  const ocupantes409 = fallo?.status === 409 ? (fallo.cuerpo?.reservasOcupantes ?? []) : [];
  const faltaMotivo = rechazar.length > 0 && !motivo.trim();

  return (
    <Dialogo
      abierto={abierto}
      onCerrar={cerrar}
      bloqueado={enviando}
      ancho="lg"
      titulo={hecho ? "Reserva aprobada" : "Aprobar reserva"}
      descripcion={hecho ? undefined : <>La reserva de <strong>{nombreIglesia}</strong> pasará a ocupar sus fechas en exclusiva.</>}
      pie={
        hecho ? (
          <Boton onClick={cerrar}>Cerrar</Boton>
        ) : (
          <>
            <Boton variante="secundario" onClick={cerrar} disabled={enviando}>Volver</Boton>
            <Boton
              onClick={aprobar}
              cargando={enviando}
              disabled={conflictos === null || faltaMotivo}
            >
              {rechazar.length > 0 ? `Aprobar y rechazar ${rechazar.length}` : "Aprobar"}
            </Boton>
          </>
        )
      }
    >
      {hecho ? (
        <div className="space-y-4 text-sm">
          <Alerta tipo="exito" titulo={`La reserva #${hecho.reserva.id} está aprobada.`} />
          {hecho.rechazadas.length > 0 && (
            <p>Se rechazaron las solicitudes {hecho.rechazadas.map((id) => `#${id}`).join(", ")}.</p>
          )}
          {hecho.pendientesBloqueadas.length > 0 && (
            <div className="space-y-2">
              <p className="font-medium text-stone-900">Quedan pendientes y bloqueadas:</p>
              <p className="text-stone-600">
                No se podrán aprobar mientras esta reserva siga aprobada. Si se cancela, podrás aprobar una de ellas.
              </p>
              <ul className="space-y-1.5">
                {hecho.pendientesBloqueadas.map((p) => <li key={p.id}><ResumenReservaEnlace reserva={p} /></li>)}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5 text-sm">
          {fallo && (
            fallo.status === 409 ? (
              <Alerta tipo="error" titulo="Las fechas ya están ocupadas">
                <p>{fallo.mensaje}</p>
                <p className="mt-2">
                  Solo puede haber una reserva aprobada por fecha. Para aprobar esta, primero cancela la reserva que
                  ocupa las fechas o cambia las fechas de esta solicitud.
                </p>
                {ocupantes409.length > 0 && (
                  <ul className="mt-2 space-y-1.5">
                    {ocupantes409.map((o) => <li key={o.id}><ResumenReservaEnlace reserva={o} /></li>)}
                  </ul>
                )}
              </Alerta>
            ) : (
              <ErroresApi mensajes={fallo.mensajes} titulo="No se pudo aprobar" />
            )
          )}

          {errorCarga && <Alerta tipo="error" titulo="No se pudieron cargar los conflictos">{errorCarga}</Alerta>}
          {conflictos === null && !errorCarga && (
            <p className="flex items-center gap-2 text-stone-500" role="status"><Spinner /> Buscando reservas que se cruzan…</p>
          )}

          {conflictos !== null && conflictos.length === 0 && (
            <Alerta tipo="info">Ninguna otra reserva se cruza con estas fechas.</Alerta>
          )}

          {ocupantes.length > 0 && !fallo && (
            <Alerta tipo="aviso" titulo="Otra reserva aprobada ocupa estas fechas">
              <p>La API rechazará la aprobación mientras esa reserva siga aprobada o finalizada.</p>
              <ul className="mt-2 space-y-1.5">
                {ocupantes.map((o) => <li key={o.id}><ResumenReservaEnlace reserva={o} /></li>)}
              </ul>
            </Alerta>
          )}

          {pendientes.length > 0 && (
            <fieldset className="space-y-3">
              <legend className="font-medium text-stone-900">
                Solicitudes pendientes que se cruzan ({pendientes.length})
              </legend>
              <p className="text-stone-600">
                Marca las que quieras <strong>rechazar</strong> al aprobar. Las que no marques quedan pendientes pero
                bloqueadas: no podrán aprobarse mientras esta siga aprobada.
              </p>
              <ul className="divide-y divide-stone-100 rounded-lg ring-1 ring-stone-200">
                {pendientes.map((p) => (
                  <li key={p.id}>
                    <label className="flex cursor-pointer items-start gap-3 p-3 hover:bg-stone-50">
                      <input
                        type="checkbox"
                        className="mt-1 size-4 accent-rose-700"
                        checked={rechazar.includes(p.id)}
                        onChange={() => alternar(p.id)}
                        aria-label={`Rechazar #${p.id} ${p.nombreIglesia}`}
                      />
                      <ResumenReservaEnlace reserva={p} />
                    </label>
                  </li>
                ))}
              </ul>
              {pendientes.length > 1 && (
                <button
                  type="button"
                  className="text-sm font-medium text-marca-700 hover:underline"
                  onClick={() => setRechazar(rechazar.length === pendientes.length ? [] : pendientes.map((p) => p.id))}
                >
                  {rechazar.length === pendientes.length ? "No rechazar ninguna" : "Rechazar todas"}
                </button>
              )}
              {rechazar.length > 0 && (
                <Campo etiqueta="Motivo del rechazo" obligatorio ayuda="Lo verán en la reserva rechazada y en su historial.">
                  {(p) => (
                    <AreaTexto
                      {...p}
                      value={motivo}
                      onChange={(e) => setMotivo(e.target.value)}
                      placeholder="Las fechas se asignaron a otra iglesia"
                    />
                  )}
                </Campo>
              )}
            </fieldset>
          )}
        </div>
      )}
    </Dialogo>
  );
}

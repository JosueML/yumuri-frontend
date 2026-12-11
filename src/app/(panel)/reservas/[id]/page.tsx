import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListaCambios } from "@/components/historial/lista-cambios";
import { BotonesAccionesReserva } from "@/components/reservas/acciones-reserva";
import { InsigniaEstado } from "@/components/reservas/insignia-estado";
import { ResumenReservaEnlace } from "@/components/reservas/resumen-reserva-enlace";
import { Alerta } from "@/components/ui/alerta";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { EstadoVacio } from "@/components/ui/estado-vacio";
import { IconoComidas, IconoCorreo, IconoHabitaciones, IconoHistorial, IconoTelefono } from "@/components/ui/iconos";
import { CabeceraTarjeta, Tarjeta } from "@/components/ui/tarjeta";
import { cargar } from "@/lib/acciones";
import { reservasApi } from "@/lib/api/endpoints";
import type { Reserva } from "@/lib/api/tipos";
import { hoy } from "@/lib/fechas";
import { formatearDiaSemana, formatearDinero, formatearFecha, formatearFechaHora, formatearFechaLarga, plural } from "@/lib/formato";
import { PERMISOS } from "@/lib/permisos";
import { DESCRIPCION_ESTADO, accionesDisponibles } from "@/lib/reservas/estados";
import { NOMBRE_TIPO_MENU, comidasPorDia, nombreTurno } from "@/lib/reservas/plan-comidas";
import { exigirRol } from "@/lib/sesion";

function idValido(valor: string): number {
  const id = Number(valor);
  if (!Number.isInteger(id) || id < 1) notFound();
  return id;
}

export async function generateMetadata({ params }: PageProps<"/reservas/[id]">): Promise<Metadata> {
  return { title: `Reserva #${(await params).id}` };
}

export default async function DetalleReserva({ params }: PageProps<"/reservas/[id]">) {
  const usuario = await exigirRol(PERMISOS.verReservas);
  const id = idValido((await params).id);
  const reserva = await cargar((c) => reservasApi.obtener(c, id));
  const acciones = accionesDisponibles(reserva, usuario.rol, hoy());
  const [conflictos, historial] = await Promise.all([
    reserva.estado === "P" || reserva.estado === "A" ? cargar((c) => reservasApi.conflictos(c, id)) : Promise.resolve([]),
    acciones.verHistorial ? cargar((c) => reservasApi.historial(c, id)) : Promise.resolve(null),
  ]);

  return (
    <>
      <EncabezadoPagina
        volver={{ href: "/reservas", texto: "Reservas" }}
        titulo={reserva.nombreIglesia}
        etiqueta={<InsigniaEstado estado={reserva.estado} />}
        descripcion={`Reserva #${reserva.id} · solicitada el ${formatearFechaHora(reserva.fechaCreacion)}`}
        acciones={<BotonesAccionesReserva reservaId={reserva.id} nombreIglesia={reserva.nombreIglesia} acciones={acciones} />}
      />

      <div className="mb-6 space-y-3">
        {reserva.motivoEstado && (
          <Alerta tipo={reserva.estado === "R" || reserva.estado === "C" ? "error" : "info"} titulo={`Motivo (${reserva.estado === "R" ? "rechazo" : reserva.estado === "C" ? "cancelación" : "estado"})`}>
            {reserva.motivoEstado}
          </Alerta>
        )}
        <AvisoConflictos reserva={reserva} conflictos={conflictos} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Tarjeta>
            <dl className="grid grid-cols-2 divide-stone-100 sm:grid-cols-4 sm:divide-x">
              <Dato termino="Entrada" valor={formatearFecha(reserva.fechaInicio)} detalle={formatearFechaLarga(reserva.fechaInicio).split(",")[0]} />
              <Dato termino="Salida" valor={formatearFecha(reserva.fechaFin)} detalle={formatearFechaLarga(reserva.fechaFin).split(",")[0]} />
              <Dato termino="Noches" valor={String(reserva.costos.noches)} />
              <Dato termino="Personas" valor={String(reserva.cantPersonas)} />
            </dl>
          </Tarjeta>

          {/* En móvil el total va arriba: la columna lateral queda al final. */}
          <Tarjeta className="flex items-center justify-between overflow-hidden bg-marca-900 px-4 py-3 text-white lg:hidden">
            <span>
              <span className="block text-sm text-marca-200">Total de la reserva</span>
              <span className="block text-xs text-marca-300 tabular">
                Habitaciones {formatearDinero(reserva.costos.habitaciones)} · Comidas {formatearDinero(reserva.costos.comidas)}
              </span>
            </span>
            <span className="text-2xl font-semibold tabular">{formatearDinero(reserva.costos.total)}</span>
          </Tarjeta>

          <Tarjeta>
            <CabeceraTarjeta titulo="Habitaciones" descripcion="Cada habitación se cobra por noche, al precio guardado en esta reserva." />
            {reserva.habitaciones.length === 0 ? (
              <EstadoVacio icono={<IconoHabitaciones />} titulo="Sin habitaciones" descripcion="Esta reserva no tiene habitaciones asignadas." className="py-8" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <caption className="sr-only">Habitaciones de la reserva</caption>
                  <thead className="text-xs text-stone-500">
                    <tr className="border-b border-stone-100">
                      <th scope="col" className="px-4 py-2 text-left font-medium sm:px-5">Habitación</th>
                      <th scope="col" className="px-4 py-2 text-right font-medium">Precio/noche</th>
                      <th scope="col" className="px-4 py-2 text-right font-medium">Noches</th>
                      <th scope="col" className="px-4 py-2 text-right font-medium sm:px-5">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {reserva.habitaciones.map((h) => (
                      <tr key={h.id}>
                        <td className="px-4 py-2.5 sm:px-5">
                          <p className="font-medium text-stone-900">{h.nombre}</p>
                          <p className="text-xs text-stone-500">Hasta {plural(h.capacidadMax, "persona")}{h.aireAcondicionado ? " · Aire acondicionado" : ""}</p>
                        </td>
                        <td className="px-4 py-2.5 text-right tabular">{formatearDinero(h.precioNoche)}</td>
                        <td className="px-4 py-2.5 text-right tabular">{h.noches}</td>
                        <td className="px-4 py-2.5 text-right font-medium tabular sm:px-5">{formatearDinero(h.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Tarjeta>

          <Tarjeta>
            <CabeceraTarjeta titulo="Plan de comidas" descripcion={`Cada comida se cobra por persona (${reserva.cantPersonas}) cada vez que se sirve.`} />
            {reserva.comidas.length === 0 ? (
              <EstadoVacio icono={<IconoComidas />} titulo="Sin comidas" descripcion="Esta reserva no tiene comidas planificadas." className="py-8" />
            ) : (
              <ol className="divide-y divide-stone-100">
                {comidasPorDia(reserva.comidas).map(({ fecha, comidas }) => (
                  <li key={fecha} className="grid gap-2 px-4 py-3 sm:grid-cols-[9rem_1fr] sm:px-5">
                    <p className="text-sm font-medium text-stone-900 capitalize">{formatearDiaSemana(fecha)}</p>
                    <ul className="space-y-1.5">
                      {comidas.map((c) => (
                        <li key={c.id} className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
                          <span>
                            <span className="text-stone-500">{nombreTurno(c.tipoMenu, c.ordenDia)}:</span>{" "}
                            <span className="text-stone-900">{c.nombre}</span>
                            <span className="sr-only"> ({NOMBRE_TIPO_MENU[c.tipoMenu]})</span>
                          </span>
                          <span className="text-stone-600 tabular">
                            {formatearDinero(c.precioPersona)} × {c.personas} = <span className="font-medium text-stone-900">{formatearDinero(c.subtotal)}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            )}
          </Tarjeta>

          {historial && (
            <Tarjeta>
              <CabeceraTarjeta titulo="Historial" descripcion="Cambios de la reserva, sus habitaciones, comidas y precios, del más reciente al más antiguo." />
              <div className="p-4 sm:p-5">
                {historial.length === 0 ? (
                  <EstadoVacio icono={<IconoHistorial />} titulo="Sin cambios registrados" className="py-6" />
                ) : (
                  <ListaCambios cambios={historial} />
                )}
              </div>
            </Tarjeta>
          )}
        </div>

        <div className="space-y-6 lg:sticky lg:top-6">
          <Tarjeta className="overflow-hidden">
            <div className="bg-marca-900 px-5 py-4 text-white">
              <p className="text-sm text-marca-200">Total de la reserva</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight tabular" data-testid="total-reserva">
                {formatearDinero(reserva.costos.total)}
              </p>
            </div>
            <dl className="divide-y divide-stone-100 text-sm">
              <div className="flex justify-between px-5 py-3">
                <dt className="text-stone-600">Habitaciones <span className="text-stone-400">({plural(reserva.costos.noches, "noche")})</span></dt>
                <dd className="font-medium tabular">{formatearDinero(reserva.costos.habitaciones)}</dd>
              </div>
              <div className="flex justify-between px-5 py-3">
                <dt className="text-stone-600">Comidas <span className="text-stone-400">({plural(reserva.comidas.length, "servicio")})</span></dt>
                <dd className="font-medium tabular">{formatearDinero(reserva.costos.comidas)}</dd>
              </div>
            </dl>
            <p className="border-t border-stone-100 bg-stone-50 px-5 py-2.5 text-xs text-stone-500">
              Precios guardados en la reserva: no cambian aunque cambie el catálogo, salvo que se decida aplicar el nuevo.
            </p>
          </Tarjeta>

          <Tarjeta>
            <CabeceraTarjeta titulo="Contacto" />
            <div className="space-y-2.5 p-4 text-sm sm:px-5">
              <p className="font-medium text-stone-900">{reserva.nombreContacto}</p>
              <a href={`tel:${reserva.telefonoContacto.replace(/\s/g, "")}`} className="flex items-center gap-2 text-marca-700 hover:underline">
                <IconoTelefono width={16} height={16} /> {reserva.telefonoContacto}
              </a>
              {reserva.emailContacto && (
                <a href={`mailto:${reserva.emailContacto}`} className="flex items-center gap-2 break-all text-marca-700 hover:underline">
                  <IconoCorreo width={16} height={16} /> {reserva.emailContacto}
                </a>
              )}
            </div>
          </Tarjeta>

          <Tarjeta>
            <CabeceraTarjeta titulo="Estado" />
            <div className="space-y-3 p-4 text-sm sm:px-5">
              <InsigniaEstado estado={reserva.estado} />
              <p className="text-stone-600">{DESCRIPCION_ESTADO[reserva.estado]}</p>
            </div>
          </Tarjeta>

          {reserva.observaciones && (
            <Tarjeta>
              <CabeceraTarjeta titulo="Observaciones" />
              <p className="p-4 text-sm whitespace-pre-line text-stone-700 sm:px-5">{reserva.observaciones}</p>
            </Tarjeta>
          )}
        </div>
      </div>
    </>
  );
}

function Dato({ termino, valor, detalle }: { termino: string; valor: string; detalle?: string }) {
  return (
    <div className="px-4 py-3.5 sm:px-5">
      <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">{termino}</dt>
      <dd className="mt-1 text-lg font-semibold text-stone-900 tabular">{valor}</dd>
      {detalle && <dd className="text-xs text-stone-500 capitalize">{detalle}</dd>}
    </div>
  );
}

function AvisoConflictos({ reserva, conflictos }: { reserva: Reserva; conflictos: Awaited<ReturnType<typeof reservasApi.conflictos>> }) {
  if (conflictos.length === 0) return null;
  const ocupantes = conflictos.filter((c) => c.estado !== "P");
  const pendientes = conflictos.filter((c) => c.estado === "P");
  if (reserva.estado === "A") {
    if (pendientes.length === 0) return null;
    return (
      <Alerta tipo="info" titulo="Solicitudes bloqueadas por esta reserva">
        <p>Estas solicitudes se cruzan con esta reserva y no podrán aprobarse mientras siga aprobada:</p>
        <ul className="mt-2 space-y-1.5">{pendientes.map((c) => <li key={c.id}><ResumenReservaEnlace reserva={c} /></li>)}</ul>
      </Alerta>
    );
  }
  return (
    <Alerta tipo="aviso" titulo={ocupantes.length > 0 ? "Las fechas ya están ocupadas" : `Se cruza con ${plural(conflictos.length, "solicitud", "solicitudes")}`}>
      {ocupantes.length > 0 ? (
        <p>Otra reserva aprobada ocupa estas fechas: esta solicitud no se puede aprobar mientras siga así.</p>
      ) : (
        <p>Al aprobar esta reserva podrás elegir cuáles rechazar; el resto quedarán bloqueadas.</p>
      )}
      <ul className="mt-2 space-y-1.5">{conflictos.map((c) => <li key={c.id}><ResumenReservaEnlace reserva={c} /></li>)}</ul>
    </Alerta>
  );
}

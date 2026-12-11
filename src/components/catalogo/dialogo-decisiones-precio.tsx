"use client";

import Link from "next/link";
import { useState } from "react";
import type { CamposDecisionPrecio } from "@/lib/api/endpoints";
import type { OpcionPrecio, ReservaAfectada } from "@/lib/api/tipos";
import {
  aplicarATodas,
  camposDecision,
  contarDecisiones,
  decidir,
  decisionesIniciales,
  opcionComun,
  sinDecidir,
  textoPreciosEnReserva,
  type Decisiones,
} from "@/lib/catalogo/decisiones-precio";
import { formatearDinero, formatearFecha, plural } from "@/lib/formato";
import { InsigniaEstado } from "../reservas/insignia-estado";
import { Alerta, ErroresApi } from "../ui/alerta";
import { Boton } from "../ui/boton";
import { cn } from "../ui/cn";
import { Dialogo } from "../ui/dialogo";

interface Props {
  abierto: boolean;
  /** Nombre del elemento cuyo precio cambia (p. ej. "Cabaña 3" o "D1 · Desayuno criollo"). */
  elemento: string;
  precioAnterior: number;
  precioNuevo: number;
  afectadas: ReservaAfectada[];
  /** Decisiones ya tomadas (al reabrir tras un 409). */
  decisionesPrevias?: Decisiones;
  /** Aviso sobre la lista (p. ej. "aparecieron reservas nuevas"). */
  aviso?: string;
  errores?: string[];
  enviando?: boolean;
  onConfirmar: (campos: CamposDecisionPrecio, decisiones: Decisiones) => void;
  onCancelar: () => void;
}

/**
 * Cambio de precio con reservas abiertas que lo usan: para cada una se elige
 * si toma el precio nuevo o mantiene el anterior, o se aplica lo mismo a todas.
 * El componente se monta de nuevo en cada apertura (ver `key` en quien lo usa).
 */
export function DialogoDecisionesPrecio({
  abierto,
  elemento,
  precioAnterior,
  precioNuevo,
  afectadas,
  decisionesPrevias,
  aviso,
  errores = [],
  enviando = false,
  onConfirmar,
  onCancelar,
}: Props) {
  const [decisiones, setDecisiones] = useState<Decisiones>(() =>
    decisionesIniciales(afectadas, decisionesPrevias),
  );
  const comun = opcionComun(afectadas, decisiones);
  const faltan = sinDecidir(afectadas, decisiones).length;
  const cuenta = contarDecisiones(afectadas, decisiones);

  return (
    <Dialogo
      abierto={abierto}
      onCerrar={onCancelar}
      bloqueado={enviando}
      ancho="lg"
      titulo="Este cambio de precio afecta a reservas"
      descripcion={
        <>
          <strong className="font-semibold text-stone-800">{elemento}</strong> pasa de{" "}
          <span className="tabular">{formatearDinero(precioAnterior)}</span> a{" "}
          <span className="tabular font-semibold text-stone-800">{formatearDinero(precioNuevo)}</span>.{" "}
          {plural(afectadas.length, "reserva abierta lo usa", "reservas abiertas lo usan")} con otro precio:
          elige para cada una si toma el precio nuevo o mantiene el que tenía.
        </>
      }
      pie={
        <div className="flex w-full flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-stone-600" aria-live="polite">
            {faltan > 0
              ? `Falta decidir ${plural(faltan, "reserva", "reservas")}.`
              : `${cuenta.nuevo} con precio nuevo · ${cuenta.anterior} ${cuenta.anterior === 1 ? "mantiene" : "mantienen"} el anterior`}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Boton variante="secundario" onClick={onCancelar} disabled={enviando}>
              Volver al formulario
            </Boton>
            <Boton
              disabled={faltan > 0}
              cargando={enviando}
              onClick={() => onConfirmar(camposDecision(afectadas, decisiones), decisiones)}
            >
              Guardar con estas decisiones
            </Boton>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {aviso && <Alerta tipo="aviso">{aviso}</Alerta>}
        <ErroresApi mensajes={errores} titulo="No se pudo guardar" />

        <fieldset className="rounded-lg bg-stone-50 p-3.5 ring-1 ring-inset ring-stone-200">
          <legend className="sr-only">Aplicar a todas</legend>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium text-stone-800" aria-hidden>
              Aplicar a todas
            </p>
            <OpcionesPrecio
              nombre="todas"
              etiqueta="Aplicar a todas"
              valor={comun}
              precioNuevo={precioNuevo}
              textoAnterior="Mantener anterior"
              onElegir={(o) => setDecisiones(aplicarATodas(afectadas, o))}
              disabled={enviando}
            />
          </div>
          <p className="mt-2 text-xs text-stone-500">
            Las reservas terminadas, rechazadas o canceladas no cambian nunca. Mantener el anterior también
            queda anotado en el historial de la reserva.
          </p>
        </fieldset>

        <ul className="divide-y divide-stone-100 rounded-lg ring-1 ring-stone-200">
          {afectadas.map((a) => {
            const actual = decisiones[a.reservacionId];
            return (
              <li
                key={a.reservacionId}
                className={cn("p-3.5 transition-colors", !actual && "bg-amber-50/50")}
              >
                <fieldset className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <legend className="sr-only">
                    Reserva #{a.reservacionId} {a.nombreIglesia}
                  </legend>
                  <div className="min-w-0 space-y-1" aria-hidden>
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-stone-900">
                      <Link
                        href={`/reservas/${a.reservacionId}`}
                        target="_blank"
                        className="hover:underline"
                        tabIndex={-1}
                      >
                        #{a.reservacionId} {a.nombreIglesia}
                      </Link>
                      <InsigniaEstado estado={a.estado} />
                    </p>
                    <p className="text-xs text-stone-500 tabular">
                      {formatearFecha(a.fechaInicio)} → {formatearFecha(a.fechaFin)} · en la reserva:{" "}
                      {textoPreciosEnReserva(a.preciosEnReserva)}
                    </p>
                  </div>
                  <OpcionesPrecio
                    nombre={`reserva-${a.reservacionId}`}
                    etiqueta={`Reserva #${a.reservacionId} ${a.nombreIglesia}`}
                    valor={actual ?? null}
                    precioNuevo={precioNuevo}
                    textoAnterior={`Mantener ${textoPreciosEnReserva(a.preciosEnReserva)}`}
                    onElegir={(o) => setDecisiones((d) => decidir(d, a.reservacionId, o))}
                    disabled={enviando}
                  />
                </fieldset>
              </li>
            );
          })}
        </ul>
      </div>
    </Dialogo>
  );
}

/** Par de opciones como botones segmentados (radios nativos por accesibilidad). */
function OpcionesPrecio({
  nombre,
  etiqueta,
  valor,
  precioNuevo,
  textoAnterior,
  onElegir,
  disabled,
}: {
  nombre: string;
  etiqueta: string;
  valor: OpcionPrecio | null;
  precioNuevo: number;
  textoAnterior: string;
  onElegir: (o: OpcionPrecio) => void;
  disabled?: boolean;
}) {
  const opciones: { valor: OpcionPrecio; texto: string; accesible: string }[] = [
    { valor: "nuevo", texto: `Nuevo · ${formatearDinero(precioNuevo)}`, accesible: "Precio nuevo" },
    { valor: "anterior", texto: textoAnterior, accesible: "Mantener anterior" },
  ];
  return (
    <div role="radiogroup" aria-label={etiqueta} className="inline-flex shrink-0 rounded-lg bg-white p-0.5 ring-1 ring-stone-300">
      {opciones.map((o) => (
        <label
          key={o.valor}
          className={cn(
            "relative flex min-h-10 cursor-pointer items-center rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors",
            "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-marca-600",
            valor === o.valor
              ? o.valor === "nuevo"
                ? "bg-marca-700 text-white"
                : "bg-stone-700 text-white"
              : "text-stone-700 hover:bg-stone-100",
            disabled && "cursor-not-allowed opacity-60",
          )}
        >
          <input
            type="radio"
            name={nombre}
            value={o.valor}
            checked={valor === o.valor}
            onChange={() => onElegir(o.valor)}
            disabled={disabled}
            aria-label={o.accesible}
            className="sr-only"
          />
          <span aria-hidden className="tabular">
            {o.texto}
          </span>
        </label>
      ))}
    </div>
  );
}

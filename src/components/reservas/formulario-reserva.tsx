"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type FormEvent } from "react";
import { guardarReserva } from "@/app/(panel)/reservas/acciones";
import type { Comida, Habitacion, Reserva, TipoMenu } from "@/lib/api/tipos";
import { noches as contarNoches } from "@/lib/fechas";
import { formatearDiaSemana, formatearDinero, plural } from "@/lib/formato";
import {
  PERSONAS_MIN,
  VALORES_VACIOS,
  esValida,
  validarReserva,
  valoresDesdeReserva,
  type ResultadoValidacion,
  type ValoresReserva,
} from "@/lib/reservas/formulario";
import {
  NOMBRE_TIPO_MENU,
  asignarATodosLosDias,
  claveTurno,
  diasDelPlan,
  planDesdeReserva,
  recortarPlan,
  separarClave,
  turnosDelPlan,
} from "@/lib/reservas/plan-comidas";
import { Alerta, ErroresApi } from "../ui/alerta";
import { Boton, BotonEnlace } from "../ui/boton";
import { AreaTexto, Campo, Entrada, Selector } from "../ui/campo";
import { cn } from "../ui/cn";
import { EstadoVacio } from "../ui/estado-vacio";
import { IconoCalendario, IconoComidas, IconoHabitaciones } from "../ui/iconos";
import { CabeceraTarjeta, Tarjeta } from "../ui/tarjeta";

interface Props {
  habitaciones: Habitacion[];
  comidas: Comida[];
  hoy: string;
  /** Al editar, la reserva actual. */
  reserva?: Reserva;
}

export function FormularioReserva({ habitaciones, comidas, hoy, reserva }: Props) {
  const router = useRouter();
  const editando = !!reserva;
  const [valores, setValores] = useState<ValoresReserva>(() => (reserva ? valoresDesdeReserva(reserva) : VALORES_VACIOS));
  const [validacion, setValidacion] = useState<ResultadoValidacion | null>(null);
  const [erroresApi, setErroresApi] = useState<{ status: number; mensajes: string[] } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [enviando, iniciar] = useTransition();

  const planOriginal = useMemo(() => (reserva ? planDesdeReserva(reserva.comidas) : {}), [reserva]);
  const contexto = useMemo(
    () => ({ hoy, comidas, fechaInicioOriginal: reserva?.fechaInicio.slice(0, 10), planOriginal }),
    [hoy, comidas, reserva, planOriginal],
  );

  // Las habitaciones que ya tiene la reserva se conservan aunque se hayan desactivado.
  const idsOriginales = new Set(reserva?.habitaciones.map((h) => h.habitacionId) ?? []);
  const habitacionesVisibles = habitaciones.filter((h) => h.activo || idsOriginales.has(h.id));
  const lineasOriginales = reserva?.habitaciones.filter((l) => !habitaciones.some((h) => h.id === l.habitacionId)) ?? [];

  const dias = diasDelPlan(valores.fechaInicio, valores.fechaFin);
  const turnos = turnosDelPlan(valores.plan);
  const noches = dias.length > 0 ? contarNoches(valores.fechaInicio, valores.fechaFin) : 0;
  const personas = Number(valores.cantPersonas) || 0;

  /** Revalida en vivo tras el primer intento de envío. */
  function actualizar(cambios: Partial<ValoresReserva>) {
    setValores((previos) => {
      const siguientes = { ...previos, ...cambios };
      if (validacion) setValidacion(validarReserva(siguientes, contexto));
      return siguientes;
    });
  }

  function cambiarFecha(campo: "fechaInicio" | "fechaFin", valor: string) {
    const siguientes = { ...valores, [campo]: valor };
    const recorte = diasDelPlan(siguientes.fechaInicio, siguientes.fechaFin).length > 0
      ? recortarPlan(siguientes.plan, siguientes.fechaInicio, siguientes.fechaFin)
      : { plan: siguientes.plan, quitadas: 0 };
    setAviso(
      recorte.quitadas > 0
        ? `Se ${recorte.quitadas === 1 ? "quitó 1 comida que quedaba" : `quitaron ${recorte.quitadas} comidas que quedaban`} fuera de la nueva estancia.`
        : null,
    );
    actualizar({ [campo]: valor, plan: recorte.plan });
  }

  function cambiarComida(clave: string, comidaId: number) {
    const plan = { ...valores.plan };
    if (comidaId) plan[clave] = comidaId;
    else delete plan[clave];
    actualizar({ plan });
  }

  function opcionesTurno(tipoMenu: TipoMenu, clave?: string) {
    const conservada = clave ? planOriginal[clave] : undefined;
    return comidas.filter((c) => c.tipoMenu === tipoMenu && (c.activo || c.id === conservada));
  }

  // Estimación del total: lo que ya estaba conserva su precio; lo nuevo, el vigente.
  const estimacion = useMemo(() => {
    const precioHabitacion = (id: number) =>
      reserva?.habitaciones.find((l) => l.habitacionId === id)?.precioNoche ?? habitaciones.find((h) => h.id === id)?.precioActual ?? 0;
    const precioComida = (clave: string, id: number) => {
      const { fecha, tipoMenu, ordenDia } = separarClave(clave);
      const linea = reserva?.comidas.find(
        (l) => l.fecha.slice(0, 10) === fecha && l.tipoMenu === tipoMenu && l.ordenDia === ordenDia && l.comidaId === id,
      );
      return linea?.precioPersona ?? comidas.find((c) => c.id === id)?.precioActual ?? 0;
    };
    const totalHabitaciones = valores.habitacionesIds.reduce((s, id) => s + precioHabitacion(id) * noches, 0);
    const totalComidas = Object.entries(valores.plan).reduce((s, [clave, id]) => s + precioComida(clave, id) * personas, 0);
    return { totalHabitaciones, totalComidas, total: totalHabitaciones + totalComidas };
  }, [valores, noches, personas, reserva, habitaciones, comidas]);

  const capacidad = valores.habitacionesIds.reduce(
    (s, id) => s + (habitaciones.find((h) => h.id === id)?.capacidadMax ?? reserva?.habitaciones.find((l) => l.habitacionId === id)?.capacidadMax ?? 0),
    0,
  );

  function enviar(e: FormEvent) {
    e.preventDefault();
    setErroresApi(null);
    const resultado = validarReserva(valores, contexto);
    setValidacion(resultado);
    if (!esValida(resultado)) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid=true], [data-error-plan]")?.focus());
      return;
    }
    iniciar(async () => {
      const r = await guardarReserva(reserva?.id ?? null, valores);
      if (r.ok) {
        router.push(`/reservas/${r.datos.id}`);
        router.refresh();
      } else {
        setErroresApi({ status: r.status, mensajes: r.mensajes });
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  const err = validacion?.erroresCampo ?? {};
  const erroresPlan = validacion?.erroresPlan ?? [];

  return (
    <form onSubmit={enviar} noValidate className="grid items-start gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        {erroresApi && (
          erroresApi.status === 409 ? (
            <Alerta tipo="error" titulo="Las nuevas fechas chocan con otra reserva aprobada">
              <p>{erroresApi.mensajes.join(" ")}</p>
              <p className="mt-2">Esta reserva está aprobada, así que sus fechas no pueden cruzarse con las de otra aprobada. Elige otras fechas o cancela la otra reserva.</p>
            </Alerta>
          ) : (
            <ErroresApi mensajes={erroresApi.mensajes} titulo="La API no aceptó la reserva" />
          )
        )}
        {validacion && !esValida(validacion) && (
          <Alerta tipo="error" titulo="Revisa los campos marcados">Hay datos que faltan o no son válidos.</Alerta>
        )}

        <Tarjeta>
          <CabeceraTarjeta titulo="Iglesia y contacto" />
          <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
            <Campo etiqueta="Nombre de la iglesia" obligatorio error={err.nombreIglesia} className="sm:col-span-2">
              {(p) => <Entrada {...p} value={valores.nombreIglesia} onChange={(e) => actualizar({ nombreIglesia: e.target.value })} autoComplete="organization" />}
            </Campo>
            <Campo etiqueta="Persona de contacto" obligatorio error={err.nombreContacto}>
              {(p) => <Entrada {...p} value={valores.nombreContacto} onChange={(e) => actualizar({ nombreContacto: e.target.value })} autoComplete="name" />}
            </Campo>
            <Campo etiqueta="Teléfono" obligatorio error={err.telefonoContacto}>
              {(p) => <Entrada {...p} type="tel" value={valores.telefonoContacto} onChange={(e) => actualizar({ telefonoContacto: e.target.value })} autoComplete="tel" />}
            </Campo>
            <Campo etiqueta="Email" ayuda="Opcional." error={err.emailContacto} className="sm:col-span-2">
              {(p) => <Entrada {...p} type="email" inputMode="email" value={valores.emailContacto} onChange={(e) => actualizar({ emailContacto: e.target.value })} autoComplete="email" />}
            </Campo>
          </div>
        </Tarjeta>

        <Tarjeta>
          <CabeceraTarjeta titulo="Estancia" descripcion="El día de salida no cuenta como noche: otra iglesia puede entrar ese mismo día." />
          <div className="grid gap-4 p-4 sm:grid-cols-3 sm:p-5">
            <Campo etiqueta="Entrada" obligatorio error={err.fechaInicio}>
              {(p) => (
                <Entrada {...p} type="date" value={valores.fechaInicio} min={editando && valores.fechaInicio < hoy ? undefined : hoy} onChange={(e) => cambiarFecha("fechaInicio", e.target.value)} />
              )}
            </Campo>
            <Campo etiqueta="Salida" obligatorio error={err.fechaFin} ayuda={noches > 0 ? plural(noches, "noche") : undefined}>
              {(p) => <Entrada {...p} type="date" value={valores.fechaFin} min={valores.fechaInicio || hoy} onChange={(e) => cambiarFecha("fechaFin", e.target.value)} />}
            </Campo>
            <Campo etiqueta="Personas" obligatorio error={err.cantPersonas} ayuda={`Mínimo ${PERSONAS_MIN}.`}>
              {(p) => <Entrada {...p} type="number" inputMode="numeric" min={PERSONAS_MIN} step={1} value={valores.cantPersonas} onChange={(e) => actualizar({ cantPersonas: e.target.value })} />}
            </Campo>
          </div>
        </Tarjeta>

        <Tarjeta>
          <CabeceraTarjeta
            titulo="Habitaciones"
            descripcion={valores.habitacionesIds.length > 0 ? `${plural(valores.habitacionesIds.length, "habitación", "habitaciones")} · capacidad para ${plural(capacidad, "persona")}` : "Elige las habitaciones activas que usará el grupo."}
          />
          {habitacionesVisibles.length === 0 && lineasOriginales.length === 0 ? (
            <EstadoVacio icono={<IconoHabitaciones />} titulo="No hay habitaciones activas" descripcion="Un administrador puede darlas de alta en Habitaciones." className="py-8" />
          ) : (
            <fieldset className="p-4 sm:p-5">
              <legend className="sr-only">Habitaciones de la reserva</legend>
              {personas > 0 && capacidad > 0 && capacidad < personas && (
                <p className="mb-3 text-sm text-amber-800">La capacidad elegida ({capacidad}) es menor que el número de personas ({personas}).</p>
              )}
              <ul className="grid gap-2 sm:grid-cols-2">
                {habitacionesVisibles.map((h) => {
                  const marcada = valores.habitacionesIds.includes(h.id);
                  return (
                    <li key={h.id}>
                      <label className={cn("flex h-full cursor-pointer items-start gap-3 rounded-lg p-3 ring-1 ring-inset transition-colors", marcada ? "bg-marca-50 ring-marca-400" : "ring-stone-200 hover:bg-stone-50")}>
                        <input
                          type="checkbox"
                          className="mt-0.5 size-4 accent-marca-700"
                          checked={marcada}
                          onChange={() => actualizar({ habitacionesIds: marcada ? valores.habitacionesIds.filter((x) => x !== h.id) : [...valores.habitacionesIds, h.id] })}
                        />
                        <span className="min-w-0 flex-1 text-sm">
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="font-medium text-stone-900">{h.nombre}</span>
                            <span className="text-stone-700 tabular">{formatearDinero(h.precioActual)}/noche</span>
                          </span>
                          <span className="block text-xs text-stone-500">
                            Hasta {plural(h.capacidadMax, "persona")}{h.aireAcondicionado ? " · Aire acondicionado" : ""}
                            {!h.activo && " · Inactiva: se mantiene en esta reserva"}
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
                {lineasOriginales.map((l) => (
                  <li key={l.habitacionId}>
                    <label className="flex h-full items-start gap-3 rounded-lg p-3 ring-1 ring-stone-200 ring-inset">
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 accent-marca-700"
                        checked={valores.habitacionesIds.includes(l.habitacionId)}
                        onChange={(e) => actualizar({ habitacionesIds: e.target.checked ? [...valores.habitacionesIds, l.habitacionId] : valores.habitacionesIds.filter((x) => x !== l.habitacionId) })}
                      />
                      <span className="text-sm">
                        <span className="font-medium text-stone-900">{l.nombre}</span>
                        <span className="block text-xs text-stone-500">Ya no está en el catálogo: si la quitas no se podrá volver a añadir.</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
          )}
        </Tarjeta>

        <Tarjeta>
          <CabeceraTarjeta
            titulo="Plan de comidas"
            descripcion={dias.length > 0 ? `Del ${formatearDiaSemana(dias[0])} al ${formatearDiaSemana(dias.at(-1)!)} (entrada y salida incluidas). Cada comida se cobra por persona.` : undefined}
          />
          {aviso && <div className="px-4 pt-4 sm:px-5"><Alerta tipo="aviso">{aviso}</Alerta></div>}
          {erroresPlan.length > 0 && (
            <div className="px-4 pt-4 sm:px-5" tabIndex={-1} data-error-plan>
              <ErroresApi mensajes={erroresPlan} titulo="Revisa el plan de comidas" />
            </div>
          )}
          {dias.length === 0 ? (
            <EstadoVacio icono={<IconoCalendario />} titulo="Elige primero las fechas" descripcion="El plan de comidas va del día de entrada al de salida." className="py-8" />
          ) : comidas.filter((c) => c.activo).length === 0 && Object.keys(valores.plan).length === 0 ? (
            <EstadoVacio icono={<IconoComidas />} titulo="No hay comidas activas" descripcion="Un administrador puede darlas de alta en Comidas." className="py-8" />
          ) : (
            <div className="space-y-4 p-4 sm:p-5">
              <details className="rounded-lg bg-stone-50 p-3 text-sm ring-1 ring-stone-200 ring-inset">
                <summary className="cursor-pointer font-medium text-stone-800">Rellenar un turno en todos los días</summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {turnos.map((t) => (
                    <label key={`${t.tipoMenu}${t.ordenDia}`} className="space-y-1">
                      <span className="block text-xs font-medium text-stone-600">{t.nombre}</span>
                      <Selector
                        aria-label={`${t.nombre} en todos los días`}
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value === "") return;
                          actualizar({ plan: asignarATodosLosDias(valores.plan, dias, t, Number(e.target.value) || null) });
                          e.target.value = "";
                        }}
                      >
                        <option value="">Elegir…</option>
                        <option value="0">Quitar en todos los días</option>
                        {opcionesTurno(t.tipoMenu).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                      </Selector>
                    </label>
                  ))}
                </div>
              </details>

              <ol className="space-y-3">
                {dias.map((dia) => {
                  const servidas = turnos.filter((t) => valores.plan[claveTurno(dia, t.tipoMenu, t.ordenDia)]).length;
                  return (
                    <li key={dia} className="rounded-lg ring-1 ring-stone-200 ring-inset">
                      <div className="flex items-center justify-between border-b border-stone-100 px-3 py-2">
                        <p className="text-sm font-medium text-stone-900 capitalize">
                          {formatearDiaSemana(dia)}
                          {dia === valores.fechaInicio && <span className="ml-2 text-xs font-normal text-stone-500">Entrada</span>}
                          {dia === valores.fechaFin && <span className="ml-2 text-xs font-normal text-stone-500">Salida</span>}
                        </p>
                        <span className="text-xs text-stone-500">{plural(servidas, "comida")}</span>
                      </div>
                      <div className="grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-3">
                        {turnos.map((t) => {
                          const clave = claveTurno(dia, t.tipoMenu, t.ordenDia);
                          return (
                            <label key={clave} className="space-y-1">
                              <span className="block text-xs font-medium text-stone-600">{t.nombre}</span>
                              <Selector
                                value={valores.plan[clave] ?? ""}
                                onChange={(e) => cambiarComida(clave, Number(e.target.value))}
                                aria-label={`${t.nombre} del ${dia}`}
                                className={valores.plan[clave] ? "ring-marca-300" : "text-stone-500"}
                              >
                                <option value="">Sin {NOMBRE_TIPO_MENU[t.tipoMenu].toLowerCase()}</option>
                                {opcionesTurno(t.tipoMenu, clave).map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.nombre} · {formatearDinero(c.precioActual)}{!c.activo ? " (inactiva)" : ""}
                                  </option>
                                ))}
                              </Selector>
                            </label>
                          );
                        })}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </Tarjeta>

        <Tarjeta>
          <CabeceraTarjeta titulo="Observaciones" />
          <div className="p-4 sm:p-5">
            <Campo etiqueta="Notas para el equipo" ayuda="Opcional: necesidades especiales, horarios de llegada…">
              {(p) => <AreaTexto {...p} rows={4} value={valores.observaciones} onChange={(e) => actualizar({ observaciones: e.target.value })} />}
            </Campo>
          </div>
        </Tarjeta>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6" aria-label="Resumen">
        <Tarjeta className="overflow-hidden">
          <div className="bg-marca-900 px-5 py-4 text-white">
            <p className="text-sm text-marca-200">Total estimado</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight tabular">{formatearDinero(estimacion.total)}</p>
          </div>
          <dl className="divide-y divide-stone-100 text-sm">
            <div className="flex justify-between px-5 py-3">
              <dt className="text-stone-600">Habitaciones <span className="text-stone-400">({plural(noches, "noche")})</span></dt>
              <dd className="font-medium tabular">{formatearDinero(estimacion.totalHabitaciones)}</dd>
            </div>
            <div className="flex justify-between px-5 py-3">
              <dt className="text-stone-600">Comidas <span className="text-stone-400">({plural(Object.keys(valores.plan).length, "servicio")} × {personas})</span></dt>
              <dd className="font-medium tabular">{formatearDinero(estimacion.totalComidas)}</dd>
            </div>
          </dl>
          <p className="border-t border-stone-100 bg-stone-50 px-5 py-2.5 text-xs text-stone-500">
            {editando ? "Lo que ya estaba conserva su precio; lo nuevo toma el precio vigente." : "Con los precios vigentes. La API calcula el importe final."}
          </p>
        </Tarjeta>
        <div className="flex flex-col gap-2">
          <Boton type="submit" cargando={enviando} className="w-full">
            {editando ? "Guardar cambios" : "Crear solicitud"}
          </Boton>
          <BotonEnlace href={reserva ? `/reservas/${reserva.id}` : "/reservas"} variante="secundario" className="w-full">
            Cancelar
          </BotonEnlace>
        </div>
        {!editando && <p className="text-xs text-stone-500">La reserva se crea como pendiente. Las fechas solo quedan ocupadas al aprobarla.</p>}
      </aside>
    </form>
  );
}

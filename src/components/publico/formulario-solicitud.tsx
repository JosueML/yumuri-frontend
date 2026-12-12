"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import { consultarDisponibilidad, enviarSolicitud } from "@/app/(publico)/acciones";
import type {
  CatalogoPublico,
  ConfiguracionPublica,
  DisponibilidadPublica,
  RespuestaSolicitudPublica,
  TipoMenu,
} from "@/lib/api/tipos";
import { noches as contarNoches } from "@/lib/fechas";
import { formatearDiaSemana, formatearDinero, plural } from "@/lib/formato";
import { bloqueoPorCaptcha, estadoCaptcha, trasEnvioFallido } from "@/lib/publico/captcha";
import { esValida, validarReserva, VALORES_VACIOS, type ResultadoValidacion, type ValoresReserva } from "@/lib/reservas/formulario";
import { diasDelPlan, recortarPlan } from "@/lib/reservas/plan-comidas";
import { EditorPlanComidas, type OpcionComida } from "../reservas/editor-plan-comidas";
import { Alerta, ErroresApi } from "../ui/alerta";
import { Boton } from "../ui/boton";
import { AreaTexto, Campo, Entrada } from "../ui/campo";
import { cn } from "../ui/cn";
import { EstadoVacio } from "../ui/estado-vacio";
import { IconoCalendario } from "../ui/iconos";
import { CabeceraTarjeta, Tarjeta } from "../ui/tarjeta";
import { AvisoDisponibilidad } from "./aviso-disponibilidad";
import { ConfirmacionSolicitud } from "./confirmacion-solicitud";
import { WidgetCaptcha } from "./widget-captcha";

interface Props {
  config: ConfiguracionPublica;
  catalogo: CatalogoPublico;
  hoy: string;
  /** Fechas propuestas desde la página de disponibilidad. */
  inicial?: { fechaInicio?: string; fechaFin?: string };
}

type ErrorEnvio = { status: number; mensajes: string[]; captcha?: boolean };

/** Mensajes para los errores que no son de validación. */
function tituloError({ status, captcha }: ErrorEnvio): string {
  if (captcha) return "Vuelve a completar la verificación";
  switch (status) {
    case 409:
      return "Las fechas elegidas no están disponibles";
    case 429:
      return "Demasiadas solicitudes seguidas";
    case 403:
      return "Las solicitudes en línea no están disponibles";
    case 0:
      return "No se pudo conectar";
    default:
      return "Revisa la solicitud";
  }
}

export function FormularioSolicitud({ config, catalogo, hoy, inicial }: Props) {
  const vacios = useMemo<ValoresReserva>(
    () => ({
      ...VALORES_VACIOS,
      cantPersonas: String(config.personasMinimas),
      fechaInicio: inicial?.fechaInicio ?? "",
      fechaFin: inicial?.fechaFin ?? "",
    }),
    [config.personasMinimas, inicial],
  );
  const [valores, setValores] = useState<ValoresReserva>(vacios);
  const [validacion, setValidacion] = useState<ResultadoValidacion | null>(null);
  const [error, setError] = useState<ErrorEnvio | null>(null);
  const [avisoRecorte, setAvisoRecorte] = useState<string | null>(null);
  const [respuesta, setRespuesta] = useState<RespuestaSolicitudPublica | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  /** Cambia para montar de nuevo el widget (los tokens son de un solo uso). */
  const [reinicioCaptcha, setReinicioCaptcha] = useState(0);
  const [enviando, iniciar] = useTransition();
  const trampa = useRef<HTMLInputElement>(null);
  const captcha = estadoCaptcha(config.captcha);
  const precios = catalogo.preciosPublicos;

  const comidas = useMemo(() => catalogo.comidas.map((c) => ({ ...c, activo: true })), [catalogo.comidas]);
  const contexto = useMemo(
    () => ({ hoy, comidas, personasMinimas: config.personasMinimas, personasMaximas: config.capacidadMaximaTotal }),
    [hoy, comidas, config.personasMinimas, config.capacidadMaximaTotal],
  );

  const dias = diasDelPlan(valores.fechaInicio, valores.fechaFin);
  const noches = dias.length > 0 ? contarNoches(valores.fechaInicio, valores.fechaFin) : 0;
  const personas = Number(valores.cantPersonas) || 0;
  const capacidad = valores.habitacionesIds.reduce(
    (s, id) => s + (catalogo.habitaciones.find((h) => h.id === id)?.capacidadMax ?? 0),
    0,
  );

  /* Disponibilidad de las fechas elegidas (si el campamento la publica). */
  const rango = dias.length > 0 && valores.fechaInicio >= hoy ? `${valores.fechaInicio}|${valores.fechaFin}` : null;
  const [disponibilidad, setDisponibilidad] = useState<{ rango: string; datos: DisponibilidadPublica | null } | null>(null);
  useEffect(() => {
    if (!config.disponibilidadPublica || !rango) return;
    let vigente = true;
    const temporizador = setTimeout(async () => {
      const [inicio, fin] = rango.split("|");
      const r = await consultarDisponibilidad(inicio, fin);
      if (vigente) setDisponibilidad({ rango, datos: r.ok ? r.datos : null });
    }, 400);
    return () => {
      vigente = false;
      clearTimeout(temporizador);
    };
  }, [config.disponibilidadPublica, rango]);
  const consultaActual = disponibilidad?.rango === rango ? disponibilidad : null;

  function actualizar(cambios: Partial<ValoresReserva>) {
    setValores((previos) => {
      const siguientes = { ...previos, ...cambios };
      if (validacion) setValidacion(validarReserva(siguientes, contexto));
      return siguientes;
    });
  }

  function cambiarFecha(campo: "fechaInicio" | "fechaFin", valor: string) {
    const siguientes = { ...valores, [campo]: valor };
    const recorte =
      diasDelPlan(siguientes.fechaInicio, siguientes.fechaFin).length > 0
        ? recortarPlan(siguientes.plan, siguientes.fechaInicio, siguientes.fechaFin)
        : { plan: siguientes.plan, quitadas: 0 };
    setAvisoRecorte(
      recorte.quitadas > 0
        ? `Se ${recorte.quitadas === 1 ? "quitó 1 comida que quedaba" : `quitaron ${recorte.quitadas} comidas que quedaban`} fuera de la nueva estancia.`
        : null,
    );
    actualizar({ [campo]: valor, plan: recorte.plan });
  }

  const opcionesTurno = useCallback(
    (tipoMenu: TipoMenu): OpcionComida[] =>
      catalogo.comidas
        .filter((c) => c.tipoMenu === tipoMenu)
        .map((c) => ({ id: c.id, nombre: c.nombre, precio: precios ? (c.precioPersona ?? null) : null })),
    [catalogo.comidas, precios],
  );

  const estimacion = useMemo(() => {
    if (!precios) return null;
    const habitaciones = valores.habitacionesIds.reduce(
      (s, id) => s + (catalogo.habitaciones.find((h) => h.id === id)?.precioNoche ?? 0) * noches,
      0,
    );
    const comidasTotal = Object.values(valores.plan).reduce(
      (s, id) => s + (catalogo.comidas.find((c) => c.id === id)?.precioPersona ?? 0) * personas,
      0,
    );
    return { habitaciones, comidas: comidasTotal, total: habitaciones + comidasTotal };
  }, [precios, valores, catalogo, noches, personas]);

  function enviar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const resultado = validarReserva(valores, contexto);
    setValidacion(resultado);
    if (!esValida(resultado)) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid=true], [data-error-plan]")?.focus());
      return;
    }
    const bloqueo = bloqueoPorCaptcha(captcha, captchaToken);
    if (bloqueo) {
      setError({ status: 400, mensajes: [bloqueo], captcha: true });
      return;
    }
    iniciar(async () => {
      const r = await enviarSolicitud(valores, trampa.current?.value ?? "", captchaToken);
      if (r.ok) {
        setRespuesta(r.datos);
      } else {
        const fallo = trasEnvioFallido(captcha, r.status, r.mensajes);
        if (fallo.reiniciar) {
          setCaptchaToken(null);
          setReinicioCaptcha((n) => n + 1);
        }
        setError({
          status: r.status,
          captcha: fallo.esCaptcha,
          mensajes:
            r.status === 429
              ? ["Has enviado varias solicitudes en poco tiempo. Espera un rato y vuelve a intentarlo, o contacta con el campamento."]
              : fallo.mensajes,
        });
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  if (respuesta) {
    return (
      <ConfirmacionSolicitud
        respuesta={respuesta}
        campamento={config.campamento}
        onOtra={() => {
          setRespuesta(null);
          setValores(vacios);
          setValidacion(null);
          setCaptchaToken(null);
          setReinicioCaptcha((n) => n + 1);
        }}
      />
    );
  }

  const err = validacion?.erroresCampo ?? {};
  const erroresPlan = validacion?.erroresPlan ?? [];

  return (
    <form onSubmit={enviar} noValidate className="grid items-start gap-6 lg:grid-cols-3" aria-label="Solicitud de reserva">
      <div className="space-y-6 lg:col-span-2">
        {error && <ErroresApi mensajes={error.mensajes} titulo={tituloError(error)} />}
        {validacion && !esValida(validacion) && (
          <Alerta tipo="error" titulo="Revisa los campos marcados">
            Hay datos que faltan o no son válidos.
          </Alerta>
        )}

        <Tarjeta>
          <CabeceraTarjeta titulo="Tu iglesia y contacto" descripcion="Con estos datos el campamento te responderá." />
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
            <Campo etiqueta="Email" ayuda="Opcional, pero recomendado." error={err.emailContacto} className="sm:col-span-2">
              {(p) => <Entrada {...p} type="email" inputMode="email" value={valores.emailContacto} onChange={(e) => actualizar({ emailContacto: e.target.value })} autoComplete="email" />}
            </Campo>
          </div>
        </Tarjeta>

        <Tarjeta>
          <CabeceraTarjeta titulo="Fechas y personas" descripcion="El día de salida no cuenta como noche." />
          <div className="space-y-4 p-4 sm:p-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <Campo etiqueta="Entrada" obligatorio error={err.fechaInicio}>
                {(p) => <Entrada {...p} type="date" value={valores.fechaInicio} min={hoy} onChange={(e) => cambiarFecha("fechaInicio", e.target.value)} />}
              </Campo>
              <Campo etiqueta="Salida" obligatorio error={err.fechaFin} ayuda={noches > 0 ? plural(noches, "noche") : undefined}>
                {(p) => <Entrada {...p} type="date" value={valores.fechaFin} min={valores.fechaInicio || hoy} onChange={(e) => cambiarFecha("fechaFin", e.target.value)} />}
              </Campo>
              <Campo
                etiqueta="Personas"
                obligatorio
                error={err.cantPersonas}
                ayuda={
                  config.capacidadMaximaTotal
                    ? `Entre ${config.personasMinimas} y ${config.capacidadMaximaTotal}.`
                    : `Mínimo ${config.personasMinimas}.`
                }
              >
                {(p) => (
                  <Entrada
                    {...p}
                    type="number"
                    inputMode="numeric"
                    min={config.personasMinimas}
                    max={config.capacidadMaximaTotal ?? undefined}
                    step={1}
                    value={valores.cantPersonas}
                    onChange={(e) => actualizar({ cantPersonas: e.target.value })}
                  />
                )}
              </Campo>
            </div>
            {config.disponibilidadPublica && rango && (
              <AvisoDisponibilidad cargando={!consultaActual} disponibilidad={consultaActual?.datos ?? null} />
            )}
          </div>
        </Tarjeta>

        <Tarjeta>
          <CabeceraTarjeta
            titulo="Habitaciones"
            descripcion={
              valores.habitacionesIds.length > 0
                ? `${plural(valores.habitacionesIds.length, "habitación", "habitaciones")} · capacidad para ${plural(capacidad, "persona")}`
                : "Opcional: elige las que te interesan. El campamento confirmará la distribución."
            }
          />
          {catalogo.habitaciones.length === 0 ? (
            <p className="p-4 text-sm text-stone-500 sm:p-5">No hay habitaciones para elegir en línea. Indica tus necesidades en las observaciones.</p>
          ) : (
            <fieldset className="p-4 sm:p-5">
              <legend className="sr-only">Habitaciones</legend>
              {personas > 0 && capacidad > 0 && capacidad < personas && (
                <p className="mb-3 text-sm text-amber-800">
                  La capacidad elegida ({capacidad}) es menor que el número de personas ({personas}).
                </p>
              )}
              <ul className="grid gap-2 sm:grid-cols-2">
                {catalogo.habitaciones.map((h) => {
                  const marcada = valores.habitacionesIds.includes(h.id);
                  return (
                    <li key={h.id}>
                      <label
                        className={cn(
                          "flex h-full cursor-pointer items-start gap-3 rounded-lg p-3 ring-1 ring-inset transition-colors",
                          marcada ? "bg-marca-50 ring-marca-400" : "ring-stone-200 hover:bg-stone-50",
                        )}
                      >
                        <input
                          type="checkbox"
                          className="mt-0.5 size-4 accent-marca-700"
                          checked={marcada}
                          onChange={() =>
                            actualizar({
                              habitacionesIds: marcada
                                ? valores.habitacionesIds.filter((x) => x !== h.id)
                                : [...valores.habitacionesIds, h.id],
                            })
                          }
                        />
                        <span className="min-w-0 flex-1 text-sm">
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="font-medium text-stone-900">{h.nombre}</span>
                            {h.precioNoche !== undefined && (
                              <span className="text-stone-700 tabular">{formatearDinero(h.precioNoche)}/noche</span>
                            )}
                          </span>
                          <span className="block text-xs text-stone-500">
                            Hasta {plural(h.capacidadMax, "persona")}
                            {h.aireAcondicionado ? " · Aire acondicionado" : ""}
                          </span>
                          {h.descripcion && <span className="mt-0.5 block text-xs text-stone-500">{h.descripcion}</span>}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          )}
        </Tarjeta>

        <Tarjeta>
          <CabeceraTarjeta
            titulo="Plan de comidas"
            descripcion={
              dias.length > 0
                ? `Opcional. Del ${formatearDiaSemana(dias[0])} al ${formatearDiaSemana(dias.at(-1)!)} (entrada y salida incluidas)${precios ? "; cada comida se cobra por persona" : ""}.`
                : undefined
            }
          />
          {avisoRecorte && (
            <div className="px-4 pt-4 sm:px-5">
              <Alerta tipo="aviso">{avisoRecorte}</Alerta>
            </div>
          )}
          {erroresPlan.length > 0 && (
            <div className="px-4 pt-4 sm:px-5" tabIndex={-1} data-error-plan>
              <ErroresApi mensajes={erroresPlan} titulo="Revisa el plan de comidas" />
            </div>
          )}
          {dias.length === 0 ? (
            <EstadoVacio
              icono={<IconoCalendario />}
              titulo="Elige primero las fechas"
              descripcion="El plan de comidas va del día de entrada al de salida."
              className="py-8"
            />
          ) : catalogo.comidas.length === 0 ? (
            <p className="p-4 text-sm text-stone-500 sm:p-5">No hay menú para elegir en línea. Indica lo que necesitas en las observaciones.</p>
          ) : (
            <div className="p-4 sm:p-5">
              <EditorPlanComidas
                dias={dias}
                fechaInicio={valores.fechaInicio}
                fechaFin={valores.fechaFin}
                plan={valores.plan}
                opciones={opcionesTurno}
                onCambiar={(plan) => actualizar({ plan })}
              />
            </div>
          )}
        </Tarjeta>

        <Tarjeta>
          <CabeceraTarjeta titulo="Observaciones" />
          <div className="space-y-4 p-4 sm:p-5">
            <Campo etiqueta="¿Algo más que debamos saber?" ayuda="Opcional: horario de llegada, necesidades especiales, actividades…">
              {(p) => <AreaTexto {...p} rows={4} value={valores.observaciones} onChange={(e) => actualizar({ observaciones: e.target.value })} />}
            </Campo>
            {/* Campo trampa: invisible para las personas; si un robot lo rellena, la API no guarda la solicitud. */}
            <div aria-hidden className="absolute -left-[10000px] h-px w-px overflow-hidden">
              <label htmlFor="sitioWeb">Sitio web (déjalo vacío)</label>
              <input ref={trampa} id="sitioWeb" name="sitioWeb" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
            </div>
            <WidgetCaptcha key={reinicioCaptcha} estado={captcha} onToken={setCaptchaToken} />
          </div>
        </Tarjeta>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6" aria-label="Resumen de la solicitud">
        <Tarjeta className="overflow-hidden">
          {estimacion ? (
            <>
              <div className="bg-marca-900 px-5 py-4 text-white">
                <p className="text-sm text-marca-200">Total estimado</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight tabular">{formatearDinero(estimacion.total)}</p>
              </div>
              <dl className="divide-y divide-stone-100 text-sm">
                <div className="flex justify-between px-5 py-3">
                  <dt className="text-stone-600">
                    Habitaciones <span className="text-stone-400">({plural(noches, "noche")})</span>
                  </dt>
                  <dd className="font-medium tabular">{formatearDinero(estimacion.habitaciones)}</dd>
                </div>
                <div className="flex justify-between px-5 py-3">
                  <dt className="text-stone-600">
                    Comidas{" "}
                    <span className="text-stone-400">
                      ({plural(Object.keys(valores.plan).length, "servicio")} × {personas})
                    </span>
                  </dt>
                  <dd className="font-medium tabular">{formatearDinero(estimacion.comidas)}</dd>
                </div>
              </dl>
              <p className="border-t border-stone-100 bg-stone-50 px-5 py-2.5 text-xs text-stone-500">
                Con los precios de hoy. El campamento confirmará el importe final.
              </p>
            </>
          ) : (
            <div className="space-y-1 px-5 py-4 text-sm">
              <p className="font-medium text-stone-900">Resumen</p>
              <p className="text-stone-600">
                {noches > 0 ? `${plural(noches, "noche")} · ` : ""}
                {plural(personas, "persona")} · {plural(Object.keys(valores.plan).length, "servicio")} de comida
              </p>
              <p className="text-xs text-stone-500">El campamento te informará del precio al revisar la solicitud.</p>
            </div>
          )}
        </Tarjeta>
        <Boton type="submit" cargando={enviando} disabled={captcha.tipo === "no-disponible"} className="w-full">
          Enviar solicitud
        </Boton>
        <p className="text-xs text-stone-500">
          Enviar la solicitud no confirma la reserva: el campamento la revisará y se pondrá en contacto contigo.
        </p>
      </aside>
    </form>
  );
}

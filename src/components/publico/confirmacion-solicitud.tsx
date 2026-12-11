import type { ConfiguracionPublica, RespuestaSolicitudPublica } from "@/lib/api/tipos";
import { formatearDinero, formatearFechaLarga, plural } from "@/lib/formato";
import { Alerta } from "../ui/alerta";
import { Boton } from "../ui/boton";
import { IconoCheck } from "../ui/iconos";
import { Tarjeta } from "../ui/tarjeta";

/** Pantalla tras enviar la solicitud: el código es lo que la persona debe guardar. */
export function ConfirmacionSolicitud({
  respuesta,
  campamento,
  onOtra,
}: {
  respuesta: RespuestaSolicitudPublica;
  campamento: ConfiguracionPublica["campamento"];
  onOtra: () => void;
}) {
  const costos = respuesta.costosEstimados;
  return (
    <Tarjeta className="mx-auto max-w-2xl overflow-hidden">
      <div className="flex flex-col items-center gap-3 bg-marca-50 px-6 py-8 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-marca-700 text-white">
          <IconoCheck width={24} height={24} />
        </span>
        <h2 className="text-xl font-semibold text-stone-900">Solicitud enviada</h2>
        <p className="text-sm text-stone-600">Guarda este código para cualquier consulta:</p>
        <p className="rounded-lg bg-white px-4 py-2 font-mono text-2xl font-semibold tracking-wider text-marca-900 ring-1 ring-marca-200" aria-label="Código de solicitud">
          {respuesta.codigo}
        </p>
      </div>
      <div className="space-y-4 p-5 sm:p-6">
        <p className="text-sm text-stone-700">{respuesta.mensaje}</p>
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-stone-500">Entrada</dt>
            <dd className="font-medium">{formatearFechaLarga(respuesta.fechaInicio.slice(0, 10))}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Salida</dt>
            <dd className="font-medium">{formatearFechaLarga(respuesta.fechaFin.slice(0, 10))}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Personas</dt>
            <dd className="font-medium">{plural(respuesta.cantPersonas, "persona")}</dd>
          </div>
        </dl>
        {costos && (
          <dl className="divide-y divide-stone-100 rounded-lg text-sm ring-1 ring-stone-200">
            <div className="flex justify-between px-4 py-2.5">
              <dt className="text-stone-600">Habitaciones ({plural(costos.noches, "noche")})</dt>
              <dd className="tabular">{formatearDinero(costos.habitaciones)}</dd>
            </div>
            <div className="flex justify-between px-4 py-2.5">
              <dt className="text-stone-600">Comidas</dt>
              <dd className="tabular">{formatearDinero(costos.comidas)}</dd>
            </div>
            <div className="flex justify-between px-4 py-2.5 font-semibold">
              <dt>Total estimado</dt>
              <dd className="tabular">{formatearDinero(costos.total)}</dd>
            </div>
          </dl>
        )}
        {respuesta.disponibilidad && (
          <Alerta tipo={respuesta.disponibilidad.fechasLibres ? "info" : "aviso"}>{respuesta.disponibilidad.aviso}</Alerta>
        )}
        <p className="text-sm text-stone-600">
          {campamento.nombre} revisará la solicitud y se pondrá en contacto contigo.
          {(campamento.email || campamento.telefono) && " Para cualquier duda: "}
          {campamento.email && (
            <a className="font-medium text-marca-800 underline" href={`mailto:${campamento.email}`}>
              {campamento.email}
            </a>
          )}
          {campamento.email && campamento.telefono && " · "}
          {campamento.telefono && (
            <a className="font-medium text-marca-800 underline" href={`tel:${campamento.telefono.replace(/\s+/g, "")}`}>
              {campamento.telefono}
            </a>
          )}
        </p>
        <Boton type="button" variante="secundario" onClick={onOtra}>
          Enviar otra solicitud
        </Boton>
      </div>
    </Tarjeta>
  );
}

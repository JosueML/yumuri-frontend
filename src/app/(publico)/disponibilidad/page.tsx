import type { Metadata } from "next";
import { AvisoDisponibilidad } from "@/components/publico/aviso-disponibilidad";
import { CalendarioPublico } from "@/components/publico/calendario-publico";
import { SinServicio } from "@/components/publico/sin-servicio";
import { Alerta } from "@/components/ui/alerta";
import { Boton, BotonEnlace } from "@/components/ui/boton";
import { Campo, Entrada } from "@/components/ui/campo";
import { CabeceraTarjeta, Tarjeta } from "@/components/ui/tarjeta";
import { publicoApi } from "@/lib/api/endpoints";
import { esDiaValido, esMesValido, hoy, mesDe, noches } from "@/lib/fechas";
import { plural } from "@/lib/formato";
import { interpretarDisponibilidad } from "@/lib/publico/disponibilidad";
import { configuracionPublica, ejecutarPublico } from "@/lib/publico/servidor";

export const metadata: Metadata = { title: "Disponibilidad" };

const texto = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function Disponibilidad({ searchParams }: PageProps<"/disponibilidad">) {
  const config = await configuracionPublica();
  if (!config) {
    return (
      <SinServicio
        titulo="El sistema de reservas no está disponible"
        descripcion="No se pudo conectar. Inténtalo de nuevo en unos minutos."
      />
    );
  }
  if (!config.disponibilidadPublica) {
    return (
      <SinServicio
        titulo="La disponibilidad no se publica en línea"
        descripcion={`Para saber si unas fechas están libres, contacta con ${config.campamento.nombre}.`}
        campamento={config.campamento}
      />
    );
  }

  const params = await searchParams;
  const diaHoy = hoy();
  const entrada = texto(params.entrada);
  const salida = texto(params.salida);
  const mesParam = texto(params.mes);
  const mes = esMesValido(mesParam) && mesParam >= mesDe(diaHoy) ? mesParam : mesDe(entrada && esDiaValido(entrada) && entrada >= diaHoy ? entrada : diaHoy);

  // Errores del rango antes de llamar a la API.
  let errorRango: string | null = null;
  if (entrada || salida) {
    if (!esDiaValido(entrada) || !esDiaValido(salida)) errorRango = "Indica la entrada y la salida.";
    else if (entrada < diaHoy) errorRango = "La entrada no puede ser una fecha pasada.";
    else if (salida <= entrada) errorRango = "La salida debe ser posterior a la entrada.";
    else if (noches(entrada, salida) > config.maxDiasConsulta) errorRango = `Consulta como máximo ${config.maxDiasConsulta} días.`;
  }
  const consultar = (entrada || salida) && !errorRango;

  const [consulta, calendario] = await Promise.all([
    consultar ? ejecutarPublico((c) => publicoApi.disponibilidad(c, entrada, salida)) : null,
    ejecutarPublico((c) => publicoApi.calendario(c, mes)),
  ]);

  const enlaceMes = (m: string) => {
    const q = new URLSearchParams();
    if (entrada) q.set("entrada", entrada);
    if (salida) q.set("salida", salida);
    q.set("mes", m);
    return `/disponibilidad?${q}#calendario`;
  };
  const lectura = consulta?.ok ? interpretarDisponibilidad(consulta.datos) : null;

  return (
    <>
      <div className="mb-6 max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Disponibilidad</h1>
        <p className="mt-1 text-sm text-stone-600">
          Comprueba si unas fechas están libres antes de solicitar la reserva. {config.coincidencias.descripcion}
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-5">
        <Tarjeta className="lg:col-span-2">
          <CabeceraTarjeta titulo="Consultar fechas" descripcion="El día de salida no cuenta como noche." />
          <form method="get" action="/disponibilidad" className="space-y-4 p-4 sm:p-5">
            <div className="grid grid-cols-2 gap-3">
              <Campo etiqueta="Entrada" obligatorio>
                {(p) => <Entrada {...p} name="entrada" type="date" min={diaHoy} defaultValue={entrada} required />}
              </Campo>
              <Campo etiqueta="Salida" obligatorio>
                {(p) => <Entrada {...p} name="salida" type="date" min={diaHoy} defaultValue={salida} required />}
              </Campo>
            </div>
            <Boton type="submit" className="w-full">
              Consultar
            </Boton>

            {errorRango && <Alerta tipo="error">{errorRango}</Alerta>}
            {consulta && !consulta.ok && (
              <Alerta tipo="error" titulo="No se pudo consultar">
                {consulta.status === 429 ? "Demasiadas consultas seguidas. Espera un minuto y vuelve a intentarlo." : consulta.mensaje}
              </Alerta>
            )}
            {consulta?.ok && (
              <div className="space-y-3">
                <p className="text-sm text-stone-600">{plural(noches(entrada, salida), "noche")}</p>
                <AvisoDisponibilidad cargando={false} disponibilidad={consulta.datos} />
                {config.solicitudPublicaHabilitada && lectura?.tono !== "bloqueado" && (
                  <BotonEnlace href={`/solicitar?entrada=${entrada}&salida=${salida}`} className="w-full">
                    Solicitar estas fechas
                  </BotonEnlace>
                )}
              </div>
            )}
          </form>
        </Tarjeta>

        <Tarjeta className="lg:col-span-3">
          <div id="calendario" className="scroll-mt-4">
            {calendario.ok ? (
              <CalendarioPublico calendario={calendario.datos} hoy={diaHoy} enlaceMes={enlaceMes} />
            ) : (
              <div className="p-4 sm:p-5">
                <Alerta tipo="error" titulo="No se pudo cargar el calendario">
                  {calendario.status === 429 ? "Demasiadas consultas seguidas. Espera un minuto y recarga la página." : calendario.mensaje}
                </Alerta>
              </div>
            )}
          </div>
        </Tarjeta>
      </div>
    </>
  );
}

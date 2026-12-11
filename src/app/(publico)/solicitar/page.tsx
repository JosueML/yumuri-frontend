import type { Metadata } from "next";
import { FormularioSolicitud } from "@/components/publico/formulario-solicitud";
import { SinServicio } from "@/components/publico/sin-servicio";
import { publicoApi } from "@/lib/api/endpoints";
import { esDiaValido, hoy } from "@/lib/fechas";
import { configuracionPublica, ejecutarPublico } from "@/lib/publico/servidor";

export const metadata: Metadata = { title: "Solicitar reserva" };

export default async function Solicitar({ searchParams }: PageProps<"/solicitar">) {
  const config = await configuracionPublica();
  if (!config) {
    return (
      <SinServicio
        titulo="El sistema de reservas no está disponible"
        descripcion="No se pudo conectar. Inténtalo de nuevo en unos minutos."
      />
    );
  }
  if (!config.solicitudPublicaHabilitada) {
    return (
      <SinServicio
        titulo="Las solicitudes en línea no están habilitadas"
        descripcion={`Para reservar en ${config.campamento.nombre}, contacta directamente con el campamento.`}
        campamento={config.campamento}
      />
    );
  }

  const catalogo = await ejecutarPublico(publicoApi.catalogo);
  if (!catalogo.ok) {
    return (
      <SinServicio
        titulo="No se pudo cargar el formulario"
        descripcion={catalogo.status === 429 ? "Demasiadas consultas seguidas. Espera un minuto y recarga la página." : catalogo.mensaje}
        campamento={config.campamento}
      />
    );
  }

  const { entrada, salida } = await searchParams;
  const diaHoy = hoy();
  const fecha = (v: string | string[] | undefined) => (typeof v === "string" && esDiaValido(v) && v >= diaHoy ? v : undefined);

  return (
    <>
      <div className="mb-6 max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Solicitar una reserva</h1>
        <p className="mt-1 text-sm text-stone-600">
          Reservas para grupos de {config.personasMinimas} personas o más
          {config.capacidadMaximaTotal ? ` (hasta ${config.capacidadMaximaTotal})` : ""}. Envía tu solicitud y{" "}
          {config.campamento.nombre} la revisará y te contactará para confirmarla.
        </p>
      </div>
      <FormularioSolicitud
        config={config}
        catalogo={catalogo.datos}
        hoy={diaHoy}
        inicial={{ fechaInicio: fecha(entrada), fechaFin: fecha(salida) }}
      />
    </>
  );
}

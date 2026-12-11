import type { Metadata } from "next";
import { FormularioReserva } from "@/components/reservas/formulario-reserva";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { cargar } from "@/lib/acciones";
import { comidasApi, habitacionesApi } from "@/lib/api/endpoints";
import { hoy } from "@/lib/fechas";
import { PERMISOS } from "@/lib/permisos";
import { exigirRol } from "@/lib/sesion";

export const metadata: Metadata = { title: "Nueva reserva" };

export default async function NuevaReserva() {
  await exigirRol(PERMISOS.gestionarReservas);
  const [habitaciones, comidas] = await Promise.all([cargar(habitacionesApi.listar), cargar(comidasApi.listar)]);
  return (
    <>
      <EncabezadoPagina
        volver={{ href: "/reservas", texto: "Reservas" }}
        titulo="Nueva reserva"
        descripcion="Registra la solicitud de una iglesia. Puede cruzarse con otras solicitudes: la exclusividad de fechas se decide al aprobar."
      />
      <FormularioReserva habitaciones={habitaciones} comidas={comidas} hoy={hoy()} />
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FormularioReserva } from "@/components/reservas/formulario-reserva";
import { Alerta } from "@/components/ui/alerta";
import { BotonEnlace } from "@/components/ui/boton";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { cargar } from "@/lib/acciones";
import { comidasApi, habitacionesApi, reservasApi } from "@/lib/api/endpoints";
import { hoy } from "@/lib/fechas";
import { PERMISOS } from "@/lib/permisos";
import { accionesDisponibles } from "@/lib/reservas/estados";
import { exigirRol } from "@/lib/sesion";

export const metadata: Metadata = { title: "Editar reserva" };

export default async function EditarReserva({ params }: PageProps<"/reservas/[id]/editar">) {
  const usuario = await exigirRol(PERMISOS.gestionarReservas);
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const [reserva, habitaciones, comidas] = await Promise.all([
    cargar((c) => reservasApi.obtener(c, id)),
    cargar(habitacionesApi.listar),
    cargar(comidasApi.listar),
  ]);
  const diaHoy = hoy();
  const volver = { href: `/reservas/${id}`, texto: `Reserva #${id}` };

  if (!accionesDisponibles(reserva, usuario.rol, diaHoy).editar) {
    return (
      <>
        <EncabezadoPagina volver={volver} titulo="Editar reserva" />
        <Alerta tipo="aviso" titulo="Esta reserva ya no se puede editar">
          <p>Solo se editan las reservas pendientes o aprobadas que no han terminado. Sus datos y precios quedan congelados.</p>
          <BotonEnlace href={volver.href} variante="secundario" className="mt-3">Volver a la reserva</BotonEnlace>
        </Alerta>
      </>
    );
  }

  return (
    <>
      <EncabezadoPagina
        volver={volver}
        titulo={`Editar: ${reserva.nombreIglesia}`}
        descripcion={reserva.estado === "A" ? "Reserva aprobada: si cambias las fechas no pueden cruzarse con otra reserva aprobada." : "Solicitud pendiente."}
      />
      <FormularioReserva habitaciones={habitaciones} comidas={comidas} hoy={diaHoy} reserva={reserva} />
    </>
  );
}

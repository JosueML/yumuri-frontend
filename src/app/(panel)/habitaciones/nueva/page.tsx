import type { Metadata } from "next";
import { FormularioHabitacion } from "@/components/catalogo/formulario-habitacion";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { Tarjeta } from "@/components/ui/tarjeta";
import { PERMISOS } from "@/lib/permisos";
import { exigirRol } from "@/lib/sesion";

export const metadata: Metadata = { title: "Nueva habitación" };

export default async function Pagina() {
  await exigirRol(PERMISOS.gestionarCatalogo);
  return (
    <div className="mx-auto max-w-2xl">
      <EncabezadoPagina
        titulo="Nueva habitación"
        descripcion="Se podrá elegir en las reservas nuevas mientras esté activa."
        volver={{ href: "/habitaciones", texto: "Habitaciones" }}
      />
      <Tarjeta className="p-4 sm:p-6">
        <FormularioHabitacion />
      </Tarjeta>
    </div>
  );
}

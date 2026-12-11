import type { Metadata } from "next";
import { FormularioComida } from "@/components/catalogo/formulario-comida";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { Tarjeta } from "@/components/ui/tarjeta";
import { PERMISOS } from "@/lib/permisos";
import { exigirRol } from "@/lib/sesion";

export const metadata: Metadata = { title: "Nueva comida" };

export default async function Pagina() {
  await exigirRol(PERMISOS.gestionarCatalogo);
  return (
    <div className="mx-auto max-w-2xl">
      <EncabezadoPagina
        titulo="Nueva comida"
        descripcion="Se ofrecerá en el plan de comidas de las reservas nuevas mientras esté activa."
        volver={{ href: "/comidas", texto: "Comidas" }}
      />
      <Tarjeta className="p-4 sm:p-6">
        <FormularioComida />
      </Tarjeta>
    </div>
  );
}

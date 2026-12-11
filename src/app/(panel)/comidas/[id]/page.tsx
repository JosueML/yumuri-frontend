import type { Metadata } from "next";
import { EliminarElemento } from "@/components/catalogo/eliminar-elemento";
import { FormularioComida } from "@/components/catalogo/formulario-comida";
import { HistorialPrecios } from "@/components/catalogo/historial-precios";
import { CodigoComida, InsigniaInactiva } from "@/components/catalogo/insignias";
import { DatosSoloLectura } from "@/components/catalogo/datos-solo-lectura";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { CabeceraTarjeta, Tarjeta } from "@/components/ui/tarjeta";
import { cargar } from "@/lib/acciones";
import { comidasApi } from "@/lib/api/endpoints";
import { codigoComida } from "@/lib/catalogo/formularios";
import { formatearDinero, formatearFechaHora } from "@/lib/formato";
import { idDeRuta } from "@/lib/id-ruta";
import { PERMISOS, puede } from "@/lib/permisos";
import { NOMBRE_TIPO_MENU } from "@/lib/reservas/plan-comidas";
import { exigirRol } from "@/lib/sesion";
import { eliminarComida } from "../acciones";

export async function generateMetadata({ params }: PageProps<"/comidas/[id]">): Promise<Metadata> {
  return { title: `Comida #${(await params).id}` };
}

export default async function Pagina({ params }: PageProps<"/comidas/[id]">) {
  const usuario = await exigirRol(PERMISOS.verCatalogo);
  const id = idDeRuta((await params).id);
  const [comida, precios] = await Promise.all([
    cargar((c) => comidasApi.obtener(c, id)),
    cargar((c) => comidasApi.historialPrecios(c, id)),
  ]);
  const admin = puede(usuario.rol, "gestionarCatalogo");
  const codigo = codigoComida(comida);

  return (
    <>
      <EncabezadoPagina
        titulo={comida.nombre}
        volver={{ href: "/comidas", texto: "Comidas" }}
        etiqueta={
          <span className="flex items-center gap-2">
            <CodigoComida codigo={codigo} />
            {!comida.activo && <InsigniaInactiva />}
          </span>
        }
        descripcion={`${NOMBRE_TIPO_MENU[comida.tipoMenu]} · ${formatearDinero(comida.precioActual)} por persona`}
        acciones={
          admin && (
            <EliminarElemento
              id={comida.id}
              nombre={`${codigo} · ${comida.nombre}`}
              tipo="la comida"
              accion={eliminarComida}
              volverA="/comidas"
            />
          )
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Tarjeta className="lg:col-span-2">
          <CabeceraTarjeta
            titulo={admin ? "Editar comida" : "Datos"}
            descripcion={`Última modificación: ${formatearFechaHora(comida.fechaModificacion)}`}
          />
          <div className="p-4 sm:p-5">
            {admin ? (
              <FormularioComida comida={comida} />
            ) : (
              <DatosSoloLectura
                datos={[
                  ["Tipo de menú", `${comida.tipoMenu} · ${NOMBRE_TIPO_MENU[comida.tipoMenu]}`],
                  ["Precio por persona", formatearDinero(comida.precioActual)],
                  ["Descripción", comida.descripcion || "Sin descripción"],
                  ["Estado", comida.activo ? "Activa: se ofrece en reservas nuevas" : "Inactiva: no se ofrece en reservas nuevas"],
                ]}
              />
            )}
          </div>
        </Tarjeta>
        <HistorialPrecios cambios={precios} unidad="por persona" />
      </div>
    </>
  );
}

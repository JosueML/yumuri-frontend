import type { Metadata } from "next";
import { DatosSoloLectura } from "@/components/catalogo/datos-solo-lectura";
import { EliminarElemento } from "@/components/catalogo/eliminar-elemento";
import { FormularioHabitacion } from "@/components/catalogo/formulario-habitacion";
import { HistorialPrecios } from "@/components/catalogo/historial-precios";
import { InsigniaInactiva } from "@/components/catalogo/insignias";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { CabeceraTarjeta, Tarjeta } from "@/components/ui/tarjeta";
import { cargar } from "@/lib/acciones";
import { habitacionesApi } from "@/lib/api/endpoints";
import { formatearDinero, formatearFechaHora, plural } from "@/lib/formato";
import { idDeRuta } from "@/lib/id-ruta";
import { PERMISOS, puede } from "@/lib/permisos";
import { exigirRol } from "@/lib/sesion";
import { eliminarHabitacion } from "../acciones";

export async function generateMetadata({ params }: PageProps<"/habitaciones/[id]">): Promise<Metadata> {
  return { title: `Habitación #${(await params).id}` };
}

export default async function Pagina({ params }: PageProps<"/habitaciones/[id]">) {
  const usuario = await exigirRol(PERMISOS.verCatalogo);
  const id = idDeRuta((await params).id);
  const [habitacion, precios] = await Promise.all([
    cargar((c) => habitacionesApi.obtener(c, id)),
    cargar((c) => habitacionesApi.historialPrecios(c, id)),
  ]);
  const admin = puede(usuario.rol, "gestionarCatalogo");

  return (
    <>
      <EncabezadoPagina
        titulo={habitacion.nombre}
        volver={{ href: "/habitaciones", texto: "Habitaciones" }}
        etiqueta={!habitacion.activo && <InsigniaInactiva />}
        descripcion={`${plural(habitacion.capacidadMax, "persona", "personas")} · ${
          habitacion.aireAcondicionado ? "con aire acondicionado" : "sin aire acondicionado"
        } · ${formatearDinero(habitacion.precioActual)} por noche`}
        acciones={
          admin && (
            <EliminarElemento
              id={habitacion.id}
              nombre={habitacion.nombre}
              tipo="la habitación"
              accion={eliminarHabitacion}
              volverA="/habitaciones"
            />
          )
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Tarjeta className="lg:col-span-2">
          <CabeceraTarjeta
            titulo={admin ? "Editar habitación" : "Datos"}
            descripcion={`Última modificación: ${formatearFechaHora(habitacion.fechaModificacion)}`}
          />
          <div className="p-4 sm:p-5">
            {admin ? (
              <FormularioHabitacion habitacion={habitacion} />
            ) : (
              <DatosSoloLectura
                datos={[
                  ["Capacidad máxima", plural(habitacion.capacidadMax, "persona", "personas")],
                  ["Precio por noche", formatearDinero(habitacion.precioActual)],
                  ["Aire acondicionado", habitacion.aireAcondicionado ? "Sí" : "No"],
                  ["Descripción", habitacion.descripcion || "Sin descripción"],
                  ["Estado", habitacion.activo ? "Activa: se ofrece en reservas nuevas" : "Inactiva: no se ofrece en reservas nuevas"],
                ]}
              />
            )}
          </div>
        </Tarjeta>
        <HistorialPrecios cambios={precios} unidad="por noche" />
      </div>
    </>
  );
}

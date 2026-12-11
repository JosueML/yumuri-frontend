import type { Metadata } from "next";
import Link from "next/link";
import { InsigniaInactiva } from "@/components/catalogo/insignias";
import { BotonEnlace } from "@/components/ui/boton";
import { cn } from "@/components/ui/cn";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { EstadoVacio } from "@/components/ui/estado-vacio";
import { IconoHabitaciones, IconoMas, IconoPersonas } from "@/components/ui/iconos";
import { Tarjeta } from "@/components/ui/tarjeta";
import { cargar } from "@/lib/acciones";
import { habitacionesApi } from "@/lib/api/endpoints";
import { formatearDinero, plural } from "@/lib/formato";
import { PERMISOS, puede } from "@/lib/permisos";
import { exigirRol } from "@/lib/sesion";

export const metadata: Metadata = { title: "Habitaciones" };

export default async function Pagina() {
  const usuario = await exigirRol(PERMISOS.verCatalogo);
  const habitaciones = (await cargar(habitacionesApi.listar)).sort(
    (a, b) => Number(b.activo) - Number(a.activo) || a.nombre.localeCompare(b.nombre, "es"),
  );
  const admin = puede(usuario.rol, "gestionarCatalogo");
  const activas = habitaciones.filter((h) => h.activo);
  const capacidad = activas.reduce((s, h) => s + h.capacidadMax, 0);

  return (
    <>
      <EncabezadoPagina
        titulo="Habitaciones"
        descripcion="Habitaciones que se pueden reservar. El precio es por noche."
        acciones={
          admin && (
            <BotonEnlace href="/habitaciones/nueva" icono={<IconoMas width={16} height={16} />}>
              Nueva habitación
            </BotonEnlace>
          )
        }
      />

      {habitaciones.length === 0 ? (
        <Tarjeta>
          <EstadoVacio
            icono={<IconoHabitaciones />}
            titulo="Aún no hay habitaciones"
            descripcion={
              admin
                ? "Crea las habitaciones del campamento para poder asignarlas a las reservas."
                : "Cuando un administrador las cree aparecerán aquí."
            }
            accion={admin && <BotonEnlace href="/habitaciones/nueva">Crear la primera habitación</BotonEnlace>}
          />
        </Tarjeta>
      ) : (
        <>
          <p className="mb-4 text-sm text-stone-600">
            {plural(activas.length, "habitación activa", "habitaciones activas")} · capacidad total{" "}
            {plural(capacidad, "persona", "personas")}
            {habitaciones.length > activas.length &&
              ` · ${plural(habitaciones.length - activas.length, "inactiva", "inactivas")}`}
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {habitaciones.map((h) => (
              <li key={h.id}>
                <Link
                  href={`/habitaciones/${h.id}`}
                  className={cn(
                    "flex h-full flex-col rounded-xl bg-white p-4 shadow-sm ring-1 ring-stone-200/80 transition hover:shadow-md hover:ring-marca-300",
                    !h.activo && "bg-stone-50",
                  )}
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className={cn("font-semibold", h.activo ? "text-stone-900" : "text-stone-500")}>{h.nombre}</span>
                    {!h.activo && <InsigniaInactiva />}
                  </span>
                  {h.descripcion && <span className="mt-1 line-clamp-2 text-sm text-stone-500">{h.descripcion}</span>}
                  <span className="mt-auto flex items-end justify-between gap-3 pt-4">
                    <span className="flex flex-wrap gap-1.5 text-xs text-stone-600">
                      <span className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-1">
                        <IconoPersonas width={14} height={14} aria-hidden />
                        {plural(h.capacidadMax, "persona", "personas")}
                      </span>
                      {h.aireAcondicionado && <span className="rounded-md bg-sky-50 px-2 py-1 text-sky-800">A/C</span>}
                    </span>
                    <span className="text-right">
                      <span className="block font-semibold text-stone-900 tabular">{formatearDinero(h.precioActual)}</span>
                      <span className="block text-xs text-stone-500">por noche</span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

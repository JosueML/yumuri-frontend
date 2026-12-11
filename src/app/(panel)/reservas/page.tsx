import type { Metadata } from "next";
import Link from "next/link";
import { InsigniaEstado } from "@/components/reservas/insignia-estado";
import { BotonEnlace, clasesBoton } from "@/components/ui/boton";
import { Entrada } from "@/components/ui/campo";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { EstadoVacio } from "@/components/ui/estado-vacio";
import { IconoBuscar, IconoFlechaDer, IconoMas, IconoReservas } from "@/components/ui/iconos";
import { Tarjeta } from "@/components/ui/tarjeta";
import { cargar } from "@/lib/acciones";
import { reservasApi } from "@/lib/api/endpoints";
import { formatearDinero, formatearFecha, plural } from "@/lib/formato";
import { PERMISOS, puede } from "@/lib/permisos";
import { ESTADOS, ESTILO_FILTRO_ACTIVO, NOMBRE_ESTADO } from "@/lib/reservas/estados";
import { contarPorEstado, filtrarReservas, hayFiltros, leerFiltros } from "@/lib/reservas/filtros";
import { exigirRol } from "@/lib/sesion";
import { cn } from "@/components/ui/cn";

export const metadata: Metadata = { title: "Reservas" };

export default async function PaginaReservas({ searchParams }: PageProps<"/reservas">) {
  const usuario = await exigirRol(PERMISOS.verReservas);
  const filtros = leerFiltros(await searchParams);
  const todas = await cargar(reservasApi.listar);
  const reservas = filtrarReservas(todas, filtros);
  const cuenta = contarPorEstado(todas);
  const conFiltros = hayFiltros(filtros);

  return (
    <>
      <EncabezadoPagina
        titulo="Reservas"
        descripcion="Solicitudes y reservas de las iglesias. Solo puede haber una reserva aprobada por fecha; las pendientes pueden cruzarse."
        acciones={
          puede(usuario.rol, "gestionarReservas") && (
            <BotonEnlace href="/reservas/nueva" icono={<IconoMas />}>
              Nueva reserva
            </BotonEnlace>
          )
        }
      />

      <Tarjeta className="mb-6">
        <form method="get" className="space-y-4 p-4 sm:p-5" aria-label="Filtros de reservas">
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-stone-800">Estado</legend>
            <div className="flex flex-wrap gap-2">
              {ESTADOS.map((estado) => (
                <label key={estado} className="cursor-pointer">
                  <input
                    type="checkbox"
                    name="estado"
                    value={estado}
                    defaultChecked={filtros.estados.includes(estado)}
                    className="peer sr-only"
                  />
                  <span
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm ring-1 ring-stone-300 ring-inset transition-colors",
                      "bg-white text-stone-700 hover:bg-stone-50 peer-focus-visible:outline-2 peer-focus-visible:outline-marca-500",
                      "peer-checked:ring-2",
                      ESTILO_FILTRO_ACTIVO[estado],
                    )}
                  >
                    {NOMBRE_ESTADO[estado]}
                    <span className="rounded-full bg-stone-100 px-1.5 text-xs text-stone-600 tabular">{cuenta[estado]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_2fr_auto]">
            <label className="space-y-1.5">
              <span className="block text-sm font-medium text-stone-800">Desde</span>
              <Entrada type="date" name="desde" defaultValue={filtros.desde} />
            </label>
            <label className="space-y-1.5">
              <span className="block text-sm font-medium text-stone-800">Hasta</span>
              <Entrada type="date" name="hasta" defaultValue={filtros.hasta} />
            </label>
            <label className="space-y-1.5 sm:col-span-2 lg:col-span-1">
              <span className="block text-sm font-medium text-stone-800">Buscar</span>
              <Entrada
                type="search"
                name="q"
                defaultValue={filtros.texto}
                placeholder="Iglesia, contacto, teléfono o nº de reserva"
              />
            </label>
            <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-1">
              <button type="submit" className={clasesBoton("primario", "md", "flex-1 lg:flex-none")}>
                <IconoBuscar width={16} height={16} />
                Filtrar
              </button>
              {conFiltros && (
                <Link href="/reservas" className={clasesBoton("secundario", "md")}>
                  Limpiar
                </Link>
              )}
            </div>
          </div>
        </form>
      </Tarjeta>

      <p className="mb-3 text-sm text-stone-500" role="status">
        {conFiltros
          ? `${plural(reservas.length, "reserva")} de ${todas.length} con estos filtros`
          : plural(todas.length, "reserva")}
      </p>

      {reservas.length === 0 ? (
        <Tarjeta>
          <EstadoVacio
            icono={<IconoReservas />}
            titulo={conFiltros ? "Ninguna reserva coincide con los filtros" : "Todavía no hay reservas"}
            descripcion={
              conFiltros
                ? "Prueba con otro estado o un rango de fechas más amplio."
                : "Cuando una iglesia solicite el campamento, su reserva aparecerá aquí."
            }
            accion={
              conFiltros ? (
                <BotonEnlace href="/reservas" variante="secundario">Quitar filtros</BotonEnlace>
              ) : (
                puede(usuario.rol, "gestionarReservas") && (
                  <BotonEnlace href="/reservas/nueva" icono={<IconoMas />}>Crear la primera</BotonEnlace>
                )
              )
            }
          />
        </Tarjeta>
      ) : (
        <>
          {/* Móvil: tarjetas */}
          <ul className="space-y-3 md:hidden">
            {reservas.map((r) => (
              <li key={r.id}>
                <Tarjeta>
                  <Link href={`/reservas/${r.id}`} className="block space-y-2 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-medium text-stone-900">{r.nombreIglesia}</p>
                      <InsigniaEstado estado={r.estado} />
                    </div>
                    <p className="text-sm text-stone-600 tabular">
                      {formatearFecha(r.fechaInicio)} → {formatearFecha(r.fechaFin)} · {plural(r.costos.noches, "noche")}
                    </p>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-stone-500">#{r.id} · {r.cantPersonas} personas</span>
                      <span className="font-semibold text-stone-900 tabular">{formatearDinero(r.costos.total)}</span>
                    </div>
                  </Link>
                </Tarjeta>
              </li>
            ))}
          </ul>

          {/* Escritorio: tabla */}
          <Tarjeta className="hidden overflow-hidden md:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Listado de reservas</caption>
              <thead className="bg-stone-50 text-xs font-medium tracking-wide text-stone-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3">Iglesia</th>
                  <th scope="col" className="px-4 py-3">Estancia</th>
                  <th scope="col" className="px-4 py-3 text-right">Personas</th>
                  <th scope="col" className="px-4 py-3">Estado</th>
                  <th scope="col" className="px-4 py-3 text-right">Total</th>
                  <th scope="col" className="w-10 px-4 py-3"><span className="sr-only">Abrir</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {reservas.map((r) => (
                  <tr key={r.id} className="group relative hover:bg-marca-50/40">
                    <td className="px-4 py-3">
                      <Link href={`/reservas/${r.id}`} className="font-medium text-stone-900 after:absolute after:inset-0">
                        {r.nombreIglesia}
                      </Link>
                      <p className="text-xs text-stone-500">#{r.id} · {r.nombreContacto}</p>
                    </td>
                    <td className="px-4 py-3 text-stone-700 tabular">
                      {formatearFecha(r.fechaInicio)} → {formatearFecha(r.fechaFin)}
                      <p className="text-xs text-stone-500">{plural(r.costos.noches, "noche")}</p>
                    </td>
                    <td className="px-4 py-3 text-right text-stone-700 tabular">{r.cantPersonas}</td>
                    <td className="px-4 py-3"><InsigniaEstado estado={r.estado} /></td>
                    <td className="px-4 py-3 text-right font-semibold text-stone-900 tabular">{formatearDinero(r.costos.total)}</td>
                    <td className="px-4 py-3 text-stone-400 group-hover:text-stone-700"><IconoFlechaDer /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Tarjeta>
        </>
      )}
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ListaCambios } from "@/components/historial/lista-cambios";
import { Alerta } from "@/components/ui/alerta";
import { clasesBoton } from "@/components/ui/boton";
import { Entrada, Selector } from "@/components/ui/campo";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { EstadoVacio } from "@/components/ui/estado-vacio";
import { IconoBuscar, IconoHistorial } from "@/components/ui/iconos";
import { Tarjeta } from "@/components/ui/tarjeta";
import { cargar } from "@/lib/acciones";
import { historialApi } from "@/lib/api/endpoints";
import { plural } from "@/lib/formato";
import { ACCIONES, ENTIDADES, NOMBRE_ACCION, NOMBRE_ENTIDAD, leerFiltrosHistorial } from "@/lib/historial";
import { PERMISOS } from "@/lib/permisos";
import { exigirRol } from "@/lib/sesion";

export const metadata: Metadata = { title: "Historial" };

export default async function Pagina({ searchParams }: PageProps<"/historial">) {
  await exigirRol(PERMISOS.verHistorialGeneral);
  const params = await searchParams;
  const filtros = leerFiltrosHistorial(params);
  const pidioId = typeof params.id === "string" && params.id.trim() !== "";
  const idSinEntidad = pidioId && !filtros.entidad;

  const todos = await cargar((c) =>
    historialApi.listar(c, {
      entidad: filtros.entidad ?? undefined,
      entidadId: filtros.entidadId ?? undefined,
    }),
  );
  // La API no filtra por acción: se filtra aquí.
  const cambios = filtros.accion ? todos.filter((c) => c.accion === filtros.accion) : todos;
  const conFiltros = !!(filtros.entidad || filtros.entidadId || filtros.accion);
  const deUnElemento = filtros.entidad && filtros.entidadId;

  return (
    <>
      <EncabezadoPagina
        titulo="Historial de cambios"
        descripcion="Quién cambió qué y cuándo. Sin elegir un elemento concreto se muestran los 100 cambios más recientes."
      />

      <Tarjeta className="mb-6">
        <form method="get" className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[1fr_10rem_1fr_auto]" aria-label="Filtros del historial">
          <label className="space-y-1.5">
            <span className="block text-sm font-medium text-stone-800">Entidad</span>
            <Selector name="entidad" defaultValue={filtros.entidad ?? ""}>
              <option value="">Todas</option>
              {ENTIDADES.map((e) => (
                <option key={e} value={e}>
                  {NOMBRE_ENTIDAD[e]}
                </option>
              ))}
            </Selector>
          </label>
          <label className="space-y-1.5">
            <span className="block text-sm font-medium text-stone-800">Nº (id)</span>
            <Entrada
              name="id"
              inputMode="numeric"
              placeholder="Ej. 12"
              defaultValue={filtros.entidadId ?? (typeof params.id === "string" ? params.id : "")}
            />
          </label>
          <label className="space-y-1.5">
            <span className="block text-sm font-medium text-stone-800">Acción</span>
            <Selector name="accion" defaultValue={filtros.accion ?? ""}>
              <option value="">Todas</option>
              {ACCIONES.map((a) => (
                <option key={a} value={a}>
                  {NOMBRE_ACCION[a]}
                </option>
              ))}
            </Selector>
          </label>
          <div className="flex items-end gap-2">
            <button type="submit" className={clasesBoton("primario", "md", "flex-1 lg:flex-none")}>
              <IconoBuscar width={16} height={16} />
              Filtrar
            </button>
            {conFiltros && (
              <Link href="/historial" className={clasesBoton("secundario", "md")}>
                Limpiar
              </Link>
            )}
          </div>
        </form>
      </Tarjeta>

      {idSinEntidad && (
        <Alerta tipo="aviso" className="mb-4">
          Para buscar por número elige también la entidad (una reserva, una comida…). Se muestran los cambios recientes.
        </Alerta>
      )}

      <p className="mb-3 text-sm text-stone-500" role="status">
        {deUnElemento
          ? `${plural(cambios.length, "cambio")} de ${NOMBRE_ENTIDAD[filtros.entidad!].toLowerCase()} #${filtros.entidadId}`
          : `${plural(cambios.length, "cambio")}${conFiltros ? " con estos filtros" : ""} entre los más recientes`}
      </p>

      <Tarjeta className="p-4 sm:p-6">
        {cambios.length === 0 ? (
          <EstadoVacio
            icono={<IconoHistorial />}
            titulo={conFiltros ? "No hay cambios con estos filtros" : "Aún no hay cambios registrados"}
            descripcion={deUnElemento ? "Revisa el número: puede que ese elemento no exista o no haya tenido cambios." : undefined}
            accion={
              conFiltros && (
                <Link href="/historial" className={clasesBoton("secundario", "md")}>
                  Ver todos los recientes
                </Link>
              )
            }
          />
        ) : (
          <ListaCambios cambios={cambios} enlazar visibles={30} />
        )}
      </Tarjeta>
    </>
  );
}

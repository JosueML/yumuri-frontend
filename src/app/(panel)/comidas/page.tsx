import type { Metadata } from "next";
import Link from "next/link";
import { CodigoComida, InsigniaInactiva } from "@/components/catalogo/insignias";
import { BotonEnlace } from "@/components/ui/boton";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { EstadoVacio } from "@/components/ui/estado-vacio";
import { IconoComidas, IconoFlechaDer, IconoMas } from "@/components/ui/iconos";
import { CabeceraTarjeta, Tarjeta } from "@/components/ui/tarjeta";
import { cargar } from "@/lib/acciones";
import { comidasApi } from "@/lib/api/endpoints";
import type { Comida, TipoMenu } from "@/lib/api/tipos";
import { codigoComida } from "@/lib/catalogo/formularios";
import { formatearDinero, plural } from "@/lib/formato";
import { PERMISOS, puede } from "@/lib/permisos";
import { exigirRol } from "@/lib/sesion";

export const metadata: Metadata = { title: "Comidas" };

const GRUPOS: { tipo: TipoMenu; titulo: string; descripcion: string }[] = [
  { tipo: "D", titulo: "Desayunos", descripcion: "Turno de desayuno (D)." },
  { tipo: "M", titulo: "Meriendas", descripcion: "Media mañana y media tarde (M)." },
  { tipo: "C", titulo: "Comidas", descripcion: "Almuerzo y cena (C)." },
];

/** Activas primero y por número de ítem. */
function ordenar(a: Comida, b: Comida) {
  return Number(b.activo) - Number(a.activo) || a.numeroItem - b.numeroItem;
}

export default async function Pagina() {
  const usuario = await exigirRol(PERMISOS.verCatalogo);
  const comidas = await cargar(comidasApi.listar);
  const admin = puede(usuario.rol, "gestionarCatalogo");
  const activas = comidas.filter((c) => c.activo).length;

  return (
    <>
      <EncabezadoPagina
        titulo="Comidas"
        descripcion="Menú que se puede asignar al plan de comidas de las reservas. El precio es por persona."
        acciones={
          admin && (
            <BotonEnlace href="/comidas/nueva" icono={<IconoMas width={16} height={16} />}>
              Nueva comida
            </BotonEnlace>
          )
        }
      />

      {comidas.length === 0 ? (
        <Tarjeta>
          <EstadoVacio
            icono={<IconoComidas />}
            titulo="Aún no hay comidas"
            descripcion={
              admin
                ? "Crea las comidas del menú para poder asignarlas al plan de las reservas."
                : "Cuando un administrador cree el menú aparecerá aquí."
            }
            accion={admin && <BotonEnlace href="/comidas/nueva">Crear la primera comida</BotonEnlace>}
          />
        </Tarjeta>
      ) : (
        <div className="space-y-6">
          <p className="text-sm text-stone-600">
            {plural(activas, "comida activa", "comidas activas")}
            {comidas.length > activas && ` · ${plural(comidas.length - activas, "inactiva", "inactivas")}`}
          </p>
          {GRUPOS.map((g) => {
            const lista = comidas.filter((c) => c.tipoMenu === g.tipo).sort(ordenar);
            return (
              <Tarjeta key={g.tipo}>
                <CabeceraTarjeta titulo={g.titulo} descripcion={g.descripcion} />
                {lista.length === 0 ? (
                  <p className="px-4 py-5 text-sm text-stone-500 sm:px-5">No hay ítems de este tipo.</p>
                ) : (
                  <ul className="divide-y divide-stone-100">
                    {lista.map((c) => (
                      <li key={c.id}>
                        <Link
                          href={`/comidas/${c.id}`}
                          className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-stone-50 sm:px-5"
                        >
                          <CodigoComida codigo={codigoComida(c)} className={c.activo ? undefined : "opacity-60"} />
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-2">
                              <span className={c.activo ? "font-medium text-stone-900" : "font-medium text-stone-500"}>
                                {c.nombre}
                              </span>
                              {!c.activo && <InsigniaInactiva />}
                            </span>
                            {c.descripcion && (
                              <span className="block truncate text-sm text-stone-500">{c.descripcion}</span>
                            )}
                          </span>
                          <span className="text-right">
                            <span className="block font-semibold text-stone-900 tabular">
                              {formatearDinero(c.precioActual)}
                            </span>
                            <span className="block text-xs text-stone-500">por persona</span>
                          </span>
                          <IconoFlechaDer width={16} height={16} className="shrink-0 text-stone-400" aria-hidden />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Tarjeta>
            );
          })}
        </div>
      )}
    </>
  );
}

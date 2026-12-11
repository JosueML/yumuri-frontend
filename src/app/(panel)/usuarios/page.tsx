import type { Metadata } from "next";
import Link from "next/link";
import { InsigniaRol } from "@/components/usuarios/insignia-rol";
import { BotonEnlace } from "@/components/ui/boton";
import { cn } from "@/components/ui/cn";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { EstadoVacio } from "@/components/ui/estado-vacio";
import { IconoFlechaDer, IconoMas, IconoUsuarios } from "@/components/ui/iconos";
import { Tarjeta } from "@/components/ui/tarjeta";
import { cargar } from "@/lib/acciones";
import { usuariosApi } from "@/lib/api/endpoints";
import type { Rol } from "@/lib/api/tipos";
import { formatearFecha } from "@/lib/formato";
import { NOMBRE_ROL, PERMISOS } from "@/lib/permisos";
import { exigirRol } from "@/lib/sesion";

export const metadata: Metadata = { title: "Usuarios" };

const ROLES: Rol[] = ["admin", "staff", "viewer"];

export default async function Pagina({ searchParams }: PageProps<"/usuarios">) {
  const yo = await exigirRol(PERMISOS.gestionarUsuarios);
  const params = await searchParams;
  const rol = ROLES.find((r) => r === params.rol) ?? null;
  const usuarios = (await cargar(usuariosApi.listar)).sort(
    (a, b) => ROLES.indexOf(a.rol) - ROLES.indexOf(b.rol) || (a.nombre ?? a.email).localeCompare(b.nombre ?? b.email, "es"),
  );
  const visibles = rol ? usuarios.filter((u) => u.rol === rol) : usuarios;
  const cuenta = (r: Rol | null) => (r ? usuarios.filter((u) => u.rol === r).length : usuarios.length);

  return (
    <>
      <EncabezadoPagina
        titulo="Usuarios"
        descripcion="Quién puede entrar al sistema y qué puede hacer. Los usuarios eliminados no pueden entrar, pero su historial se conserva."
        acciones={
          <BotonEnlace href="/usuarios/nuevo" icono={<IconoMas width={16} height={16} />}>
            Nuevo usuario
          </BotonEnlace>
        }
      />

      <nav aria-label="Filtrar por rol" className="mb-4 flex flex-wrap gap-2">
        {[null, ...ROLES].map((r) => {
          const activo = r === rol;
          return (
            <Link
              key={r ?? "todos"}
              href={r ? `/usuarios?rol=${r}` : "/usuarios"}
              aria-current={activo ? "page" : undefined}
              className={cn(
                "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium ring-1 ring-inset transition-colors",
                activo ? "bg-marca-800 text-white ring-marca-800" : "bg-white text-stone-700 ring-stone-300 hover:bg-stone-50",
              )}
            >
              {r ? NOMBRE_ROL[r] : "Todos"}
              <span className={cn("tabular text-xs", activo ? "text-marca-100" : "text-stone-500")}>{cuenta(r)}</span>
            </Link>
          );
        })}
      </nav>

      <Tarjeta>
        {visibles.length === 0 ? (
          <EstadoVacio
            icono={<IconoUsuarios />}
            titulo={rol ? `No hay usuarios con rol ${NOMBRE_ROL[rol]}` : "No hay usuarios"}
            accion={rol && <BotonEnlace href="/usuarios" variante="secundario">Ver todos</BotonEnlace>}
          />
        ) : (
          <ul className="divide-y divide-stone-100">
            {visibles.map((u) => (
              <li key={u.id}>
                <Link href={`/usuarios/${u.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-stone-50 sm:px-5">
                  <span
                    aria-hidden
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-sm font-semibold text-stone-600 uppercase"
                  >
                    {(u.nombre || u.email).slice(0, 1)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-medium text-stone-900">{u.nombre || u.email}</span>
                      {u.id === yo.id && (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
                          Tú
                        </span>
                      )}
                    </span>
                    {u.nombre && <span className="block truncate text-sm text-stone-500">{u.email}</span>}
                  </span>
                  <span className="hidden text-right text-xs text-stone-500 sm:block">
                    {u.fechaCreacion && <>Alta: {formatearFecha(u.fechaCreacion)}</>}
                  </span>
                  <InsigniaRol rol={u.rol} />
                  <IconoFlechaDer width={16} height={16} className="shrink-0 text-stone-400" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </>
  );
}

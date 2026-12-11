import type { Metadata } from "next";
import Link from "next/link";
import { IconoDeNav } from "@/components/panel/icono-nav";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { IconoFlechaDer } from "@/components/ui/iconos";
import { Tarjeta } from "@/components/ui/tarjeta";
import { DESCRIPCION_ROL, NOMBRE_ROL, navegacionPara } from "@/lib/permisos";
import { usuarioActual } from "@/lib/sesion";

export const metadata: Metadata = { title: "Inicio" };

export default async function Inicio() {
  const usuario = await usuarioActual();
  const accesos = navegacionPara(usuario.rol)
    .flatMap((s) => s.elementos)
    .filter((e) => e.href !== "/");

  return (
    <>
      <EncabezadoPagina
        titulo={`Hola, ${usuario.nombre || usuario.email}`}
        descripcion={`${NOMBRE_ROL[usuario.rol]}: ${DESCRIPCION_ROL[usuario.rol]}`}
      />
      <h2 className="mb-3 text-sm font-medium text-stone-500">Accesos rápidos</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {accesos.map((e) => (
          <li key={e.href}>
            <Tarjeta className="transition-shadow hover:shadow-md">
              <Link href={e.href} className="flex items-center gap-3 p-4">
                <span className="flex size-10 items-center justify-center rounded-lg bg-marca-50 text-marca-700">
                  <IconoDeNav icono={e.icono} />
                </span>
                <span className="flex-1 font-medium text-stone-900">{e.etiqueta}</span>
                <IconoFlechaDer className="text-stone-400" />
              </Link>
            </Tarjeta>
          </li>
        ))}
      </ul>
    </>
  );
}

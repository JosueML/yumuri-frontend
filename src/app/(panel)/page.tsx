import type { Metadata } from "next";
import Link from "next/link";
import { IconoDeNav } from "@/components/panel/icono-nav";
import { InsigniaEstado } from "@/components/reservas/insignia-estado";
import { BotonEnlace } from "@/components/ui/boton";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { EstadoVacio } from "@/components/ui/estado-vacio";
import { IconoFlechaDer, IconoMas, IconoReservas } from "@/components/ui/iconos";
import { CabeceraTarjeta, Tarjeta } from "@/components/ui/tarjeta";
import { cargar } from "@/lib/acciones";
import { reservasApi } from "@/lib/api/endpoints";
import type { Reserva } from "@/lib/api/tipos";
import { hoy } from "@/lib/fechas";
import { formatearDinero, formatearFecha } from "@/lib/formato";
import { DESCRIPCION_ROL, NOMBRE_ROL, navegacionPara, puede } from "@/lib/permisos";
import { usuarioActual } from "@/lib/sesion";

export const metadata: Metadata = { title: "Inicio" };

export default async function Inicio() {
  const usuario = await usuarioActual();
  const reservas = await cargar(reservasApi.listar);
  const diaHoy = hoy();
  const porEntrada = (a: Reserva, b: Reserva) => a.fechaInicio.localeCompare(b.fechaInicio);
  const pendientes = reservas.filter((r) => r.estado === "P" && r.fechaFin >= diaHoy).sort(porEntrada);
  const enCurso = reservas.filter((r) => r.estado === "A" && r.fechaInicio <= diaHoy && diaHoy < r.fechaFin);
  const proximas = reservas.filter((r) => r.estado === "A" && r.fechaInicio > diaHoy).sort(porEntrada);
  const porFinalizar = reservas.filter((r) => r.estado === "A" && r.fechaFin <= diaHoy);
  const accesos = navegacionPara(usuario.rol).flatMap((s) => s.elementos).filter((e) => e.href !== "/");

  const indicadores = [
    { etiqueta: "Solicitudes pendientes", valor: pendientes.length, href: "/reservas?estado=P", color: "text-amber-700" },
    { etiqueta: "Grupos en el campamento", valor: enCurso.length, href: "/calendario", color: "text-marca-700" },
    { etiqueta: "Próximas aprobadas", valor: proximas.length, href: "/reservas?estado=A", color: "text-marca-700" },
  ];

  return (
    <>
      <EncabezadoPagina
        titulo={`Hola, ${usuario.nombre || usuario.email}`}
        descripcion={`${NOMBRE_ROL[usuario.rol]}: ${DESCRIPCION_ROL[usuario.rol]}`}
        acciones={puede(usuario.rol, "gestionarReservas") && <BotonEnlace href="/reservas/nueva" icono={<IconoMas />}>Nueva reserva</BotonEnlace>}
      />

      <ul className="mb-6 grid gap-3 sm:grid-cols-3">
        {indicadores.map((i) => (
          <li key={i.etiqueta}>
            <Tarjeta className="transition-shadow hover:shadow-md">
              <Link href={i.href} className="block p-4">
                <p className="text-sm text-stone-600">{i.etiqueta}</p>
                <p className={`mt-1 text-3xl font-semibold tabular ${i.color}`}>{i.valor}</p>
              </Link>
            </Tarjeta>
          </li>
        ))}
      </ul>

      {porFinalizar.length > 0 && puede(usuario.rol, "gestionarReservas") && (
        <Tarjeta className="mb-6 bg-sky-50/60">
          <CabeceraTarjeta titulo="Estancias terminadas sin finalizar" descripcion="Ya pasó su fecha de salida: márcalas como finalizadas." />
          <ListaReservas reservas={porFinalizar} />
        </Tarjeta>
      )}

      <div className="mb-8 grid gap-6 lg:grid-cols-2">
        <Tarjeta>
          <CabeceraTarjeta titulo="Pendientes de decisión" acciones={<Link href="/reservas?estado=P" className="text-sm font-medium text-marca-700 hover:underline">Ver todas</Link>} />
          {pendientes.length === 0 ? (
            <EstadoVacio icono={<IconoReservas />} titulo="No hay solicitudes pendientes" className="py-8" />
          ) : (
            <ListaReservas reservas={pendientes.slice(0, 5)} />
          )}
        </Tarjeta>
        <Tarjeta>
          <CabeceraTarjeta titulo="En curso y próximas" acciones={<Link href="/calendario" className="text-sm font-medium text-marca-700 hover:underline">Calendario</Link>} />
          {enCurso.length + proximas.length === 0 ? (
            <EstadoVacio icono={<IconoReservas />} titulo="No hay reservas aprobadas próximas" className="py-8" />
          ) : (
            <ListaReservas reservas={[...enCurso, ...proximas].slice(0, 5)} />
          )}
        </Tarjeta>
      </div>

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

function ListaReservas({ reservas }: { reservas: Reserva[] }) {
  return (
    <ul className="divide-y divide-stone-100">
      {reservas.map((r) => (
        <li key={r.id}>
          <Link href={`/reservas/${r.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-stone-50 sm:px-5">
            <span className="min-w-0">
              <span className="block truncate font-medium text-stone-900">{r.nombreIglesia}</span>
              <span className="block text-sm text-stone-600 tabular">{formatearFecha(r.fechaInicio)} → {formatearFecha(r.fechaFin)}</span>
            </span>
            <span className="flex shrink-0 flex-col items-end gap-1">
              <InsigniaEstado estado={r.estado} />
              <span className="text-xs text-stone-500 tabular">{formatearDinero(r.costos.total)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

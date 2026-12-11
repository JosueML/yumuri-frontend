import type { Metadata } from "next";
import Link from "next/link";
import { clasesBoton } from "@/components/ui/boton";
import { cn } from "@/components/ui/cn";
import { Entrada } from "@/components/ui/campo";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { EstadoVacio } from "@/components/ui/estado-vacio";
import { IconoAuditoria, IconoBuscar } from "@/components/ui/iconos";
import { Tarjeta } from "@/components/ui/tarjeta";
import { cargar } from "@/lib/acciones";
import { auditoriaApi } from "@/lib/api/endpoints";
import type { RegistroAuditoria } from "@/lib/api/tipos";
import {
  FILTROS_TIPO,
  filtrarAuditoria,
  interpretarAccion,
  leerFiltrosAuditoria,
  resumirAgente,
  type Metodo,
} from "@/lib/auditoria";
import { formatearFechaHora, plural } from "@/lib/formato";
import { NOMBRE_ROL, PERMISOS } from "@/lib/permisos";
import { exigirRol } from "@/lib/sesion";

export const metadata: Metadata = { title: "Auditoría" };

const ESTILO_METODO: Record<Metodo, string> = {
  POST: "bg-marca-50 text-marca-800 ring-marca-200",
  PATCH: "bg-sky-50 text-sky-800 ring-sky-200",
  PUT: "bg-sky-50 text-sky-800 ring-sky-200",
  DELETE: "bg-rose-50 text-rose-800 ring-rose-200",
  GET: "bg-stone-100 text-stone-600 ring-stone-200",
  OTRO: "bg-stone-100 text-stone-600 ring-stone-200",
};

function hrefTipo(tipo: string | null, q: string) {
  const p = new URLSearchParams();
  if (tipo) p.set("tipo", tipo);
  if (q) p.set("q", q);
  const s = p.toString();
  return s ? `/auditoria?${s}` : "/auditoria";
}

export default async function Pagina({ searchParams }: PageProps<"/auditoria">) {
  await exigirRol(PERMISOS.verAuditoria);
  const filtros = leerFiltrosAuditoria(await searchParams);
  const todos = await cargar(auditoriaApi.listar);
  const registros = filtrarAuditoria(todos, filtros);
  const conFiltros = !!(filtros.tipo || filtros.q);

  return (
    <>
      <EncabezadoPagina
        titulo="Auditoría"
        descripcion="Las últimas 100 peticiones atendidas por la API: quién, qué, cuándo y desde dónde. Las contraseñas nunca se guardan."
      />

      <Tarjeta className="mb-6">
        <div className="space-y-4 p-4 sm:p-5">
          <nav aria-label="Tipo de petición" className="flex flex-wrap gap-2">
            {[null, ...FILTROS_TIPO.map((f) => f.valor)].map((tipo) => {
              const activo = tipo === filtros.tipo;
              const nombre = tipo ? FILTROS_TIPO.find((f) => f.valor === tipo)!.nombre : "Todas";
              return (
                <Link
                  key={tipo ?? "todas"}
                  href={hrefTipo(tipo, filtros.q)}
                  aria-current={activo ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-9 items-center rounded-full px-3 text-sm font-medium ring-1 ring-inset transition-colors",
                    activo ? "bg-marca-800 text-white ring-marca-800" : "bg-white text-stone-700 ring-stone-300 hover:bg-stone-50",
                  )}
                >
                  {nombre}
                </Link>
              );
            })}
          </nav>
          <form method="get" className="flex flex-col gap-2 sm:flex-row" aria-label="Buscar en la auditoría">
            {filtros.tipo && <input type="hidden" name="tipo" value={filtros.tipo} />}
            <label className="flex-1">
              <span className="sr-only">Buscar</span>
              <Entrada type="search" name="q" defaultValue={filtros.q} placeholder="Email, ruta, IP o acción" />
            </label>
            <button type="submit" className={clasesBoton("primario", "md")}>
              <IconoBuscar width={16} height={16} />
              Buscar
            </button>
            {conFiltros && (
              <Link href="/auditoria" className={clasesBoton("secundario", "md")}>
                Limpiar
              </Link>
            )}
          </form>
        </div>
      </Tarjeta>

      <p className="mb-3 text-sm text-stone-500" role="status">
        {conFiltros ? `${plural(registros.length, "registro")} de ${todos.length} con estos filtros` : plural(todos.length, "registro")}
      </p>

      <Tarjeta>
        {registros.length === 0 ? (
          <EstadoVacio
            icono={<IconoAuditoria />}
            titulo={conFiltros ? "Ningún registro coincide" : "Aún no hay registros"}
            accion={
              conFiltros && (
                <Link href="/auditoria" className={clasesBoton("secundario", "md")}>
                  Ver todos
                </Link>
              )
            }
          />
        ) : (
          <ul className="divide-y divide-stone-100">
            {registros.map((r) => (
              <Registro key={r.id} registro={r} />
            ))}
          </ul>
        )}
      </Tarjeta>
    </>
  );
}

function Registro({ registro: r }: { registro: RegistroAuditoria }) {
  const accion = interpretarAccion(r);
  const payload = r.payload && Object.keys(r.payload).length > 0 ? r.payload : null;
  return (
    <li className="px-4 py-3 sm:px-5">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-4">
        <time dateTime={r.fecha} className="shrink-0 text-xs text-stone-500 tabular sm:w-36 sm:pt-0.5">
          {formatearFechaHora(r.fecha)}
        </time>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className={cn("rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold ring-1 ring-inset", ESTILO_METODO[accion.metodo])}>
              {accion.metodo === "OTRO" ? r.accion.split(" ")[0] : accion.metodo}
            </span>
            {accion.enlace ? (
              <Link href={accion.enlace} className="font-medium text-stone-900 hover:underline">
                {accion.descripcion}
              </Link>
            ) : (
              <span className="font-medium text-stone-900">{accion.descripcion}</span>
            )}
          </p>
          <p className="text-xs text-stone-500">
            <span className="text-stone-700">{r.actorEmail ?? "Sin sesión"}</span>
            {r.actorRol && ` · ${NOMBRE_ROL[r.actorRol as keyof typeof NOMBRE_ROL] ?? r.actorRol}`}
            {" · "}
            <span className="font-mono">{accion.ruta}</span>
          </p>
          <p className="text-xs text-stone-500">
            IP {r.ip ?? "—"} · {resumirAgente(r.userAgent)}
          </p>
          {payload && (
            <details className="group">
              <summary className="cursor-pointer text-xs font-medium text-marca-700 hover:underline">Ver datos enviados</summary>
              <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-stone-900 p-3 text-xs leading-relaxed text-stone-100">
                {JSON.stringify(payload, null, 2)}
              </pre>
            </details>
          )}
        </div>
      </div>
    </li>
  );
}

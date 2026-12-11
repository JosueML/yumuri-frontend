import type { Metadata } from "next";
import Link from "next/link";
import { NavegacionPublica } from "@/components/publico/navegacion-publica";
import { IconoCorreo, IconoHoja, IconoTelefono } from "@/components/ui/iconos";
import { configuracionPublica } from "@/lib/publico/servidor";

/** Nombre y contacto del campamento salen siempre de GET /publico/configuracion. */
export async function generateMetadata(): Promise<Metadata> {
  const config = await configuracionPublica();
  const nombre = config?.campamento.nombre;
  return {
    title: nombre ? { default: nombre, template: `%s · ${nombre}` } : { default: "Reservas", template: "%s" },
    description: nombre ? `Solicitud de reservas de ${nombre}` : undefined,
    robots: { index: true, follow: true },
  };
}

export default async function LayoutPublico({ children }: LayoutProps<"/">) {
  const config = await configuracionPublica();
  const campamento = config?.campamento;

  return (
    <div className="flex min-h-dvh flex-col bg-fondo">
      <header className="border-b border-marca-900/10 bg-marca-950 text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-6">
          <Link href="/solicitar" className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-amber-200 text-marca-900">
              <IconoHoja width={20} height={20} />
            </span>
            <span className="leading-tight">
              <span className="block font-semibold">{campamento?.nombre ?? "Reservas"}</span>
              <span className="block text-xs text-marca-300">Reservas para grupos</span>
            </span>
          </Link>
          {config && (
            <NavegacionPublica
              enlaces={[
                ...(config.solicitudPublicaHabilitada ? [{ href: "/solicitar", texto: "Solicitar reserva" }] : []),
                ...(config.disponibilidadPublica ? [{ href: "/disponibilidad", texto: "Disponibilidad" }] : []),
              ]}
            />
          )}
        </div>
      </header>

      <main id="contenido" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>

      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6 text-sm text-stone-600 sm:flex-row sm:items-start sm:justify-between sm:px-6">
          {campamento ? (
            <address className="space-y-1 not-italic" aria-label="Contacto del campamento">
              <p className="font-medium text-stone-900">{campamento.nombre}</p>
              {campamento.direccion && <p>{campamento.direccion}</p>}
              <p className="flex flex-wrap gap-x-4 gap-y-1">
                {campamento.telefono && (
                  <a href={`tel:${campamento.telefono.replace(/\s+/g, "")}`} className="inline-flex items-center gap-1.5 hover:text-marca-800">
                    <IconoTelefono width={14} height={14} aria-hidden />
                    {campamento.telefono}
                  </a>
                )}
                {campamento.email && (
                  <a href={`mailto:${campamento.email}`} className="inline-flex items-center gap-1.5 hover:text-marca-800">
                    <IconoCorreo width={14} height={14} aria-hidden />
                    {campamento.email}
                  </a>
                )}
              </p>
            </address>
          ) : (
            <p>Sistema de reservas</p>
          )}
          <Link href="/login" className="text-stone-500 hover:text-stone-800">
            Acceso del personal
          </Link>
        </div>
      </footer>
    </div>
  );
}

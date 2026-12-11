"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import type { Usuario } from "@/lib/api/tipos";
import { NOMBRE_ROL, rutaActiva, type SeccionNav } from "@/lib/permisos";
import { cn } from "../ui/cn";
import { IconoCerrar, IconoHoja, IconoMenu, IconoPerfil, IconoSalir } from "../ui/iconos";
import { IconoDeNav } from "./icono-nav";

interface PropsMarco {
  usuario: Usuario;
  navegacion: SeccionNav[];
  cerrarSesion: () => Promise<void>;
  children: ReactNode;
}

function Marca() {
  return (
    <Link href="/" className="flex items-center gap-3 rounded-lg px-2 py-1">
      <span className="flex size-9 items-center justify-center rounded-lg bg-amber-200 text-marca-900">
        <IconoHoja />
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-semibold text-white">Campamento Yumuri</span>
        <span className="block text-xs text-marca-300">Reservas</span>
      </span>
    </Link>
  );
}

function Navegacion({
  navegacion,
  pathname,
  usuario,
  cerrarSesion,
}: Omit<PropsMarco, "children"> & { pathname: string }) {
  return (
    <div className="flex h-full flex-col">
      <nav aria-label="Principal" className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {navegacion.map((seccion) => (
          <div key={seccion.titulo}>
            <p className="px-3 pb-2 text-xs font-medium tracking-wide text-marca-400 uppercase">
              {seccion.titulo}
            </p>
            <ul className="space-y-0.5">
              {seccion.elementos.map((e) => {
                const activo = rutaActiva(e.href, pathname);
                return (
                  <li key={e.href}>
                    <Link
                      href={e.href}
                      aria-current={activo ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                        activo
                          ? "bg-marca-800 font-medium text-white"
                          : "text-marca-100 hover:bg-marca-900 hover:text-white",
                      )}
                    >
                      <IconoDeNav icono={e.icono} />
                      {e.etiqueta}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-marca-800/80 p-3">
        <Link
          href="/perfil"
          aria-current={pathname === "/perfil" ? "page" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 transition-colors",
            pathname === "/perfil" ? "bg-marca-800" : "hover:bg-marca-900",
          )}
        >
          <IconoPerfil className="text-marca-200" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-medium text-white">
              {usuario.nombre || usuario.email}
            </span>
            <span className="block text-xs text-marca-300">
              Mi perfil · {NOMBRE_ROL[usuario.rol]}
            </span>
          </span>
        </Link>
        <form action={cerrarSesion}>
          <button
            type="submit"
            className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-marca-100 hover:bg-marca-900 hover:text-white"
          >
            <IconoSalir />
            Cerrar sesión
          </button>
        </form>
      </div>
    </div>
  );
}

/** Marco del panel: barra lateral fija en escritorio y cajón en móvil. */
export function MarcoPanel({ usuario, navegacion, cerrarSesion, children }: PropsMarco) {
  const pathname = usePathname();
  // El cajón recuerda en qué ruta se abrió: al navegar queda cerrado sin efectos.
  const [menuAbiertoEn, setMenuAbiertoEn] = useState<string | null>(null);
  const menuAbierto = menuAbiertoEn === pathname;
  const setMenuAbierto = (abierto: boolean) => setMenuAbiertoEn(abierto ? pathname : null);

  // Bloquear el scroll del fondo y cerrar con Esc mientras está abierto.
  useEffect(() => {
    if (!menuAbierto) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const alPulsar = (e: KeyboardEvent) => e.key === "Escape" && setMenuAbiertoEn(null);
    window.addEventListener("keydown", alPulsar);
    return () => {
      document.body.style.overflow = anterior;
      window.removeEventListener("keydown", alPulsar);
    };
  }, [menuAbierto]);

  const props = { usuario, navegacion, cerrarSesion, pathname };

  return (
    <div className="min-h-dvh lg:pl-64">
      <a
        href="#contenido"
        className="sr-only z-50 rounded-lg bg-white px-4 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Saltar al contenido
      </a>

      {/* Escritorio */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-marca-950 lg:flex">
        <div className="px-3 pt-5 pb-2">
          <Marca />
        </div>
        <Navegacion {...props} />
      </aside>

      {/* Móvil: barra superior */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-marca-950 px-3 lg:hidden">
        <Marca />
        <button
          type="button"
          onClick={() => setMenuAbierto(true)}
          className="rounded-lg p-2 text-marca-100 hover:bg-marca-900"
          aria-label="Abrir menú"
          aria-expanded={menuAbierto}
          aria-controls="menu-movil"
        >
          <IconoMenu />
        </button>
      </header>

      {/* Móvil: cajón */}
      {menuAbierto && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú">
          <button
            type="button"
            className="absolute inset-0 bg-stone-950/50"
            aria-label="Cerrar menú"
            onClick={() => setMenuAbierto(false)}
          />
          <aside id="menu-movil" className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-marca-950 shadow-xl">
            <div className="flex items-center justify-between px-3 pt-4 pb-2">
              <Marca />
              <button
                type="button"
                onClick={() => setMenuAbierto(false)}
                className="rounded-lg p-2 text-marca-100 hover:bg-marca-900"
                aria-label="Cerrar menú"
                autoFocus
              >
                <IconoCerrar />
              </button>
            </div>
            <Navegacion {...props} />
          </aside>
        </div>
      )}

      <main id="contenido" className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {children}
      </main>
    </div>
  );
}

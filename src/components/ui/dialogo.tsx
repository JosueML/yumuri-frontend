"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "./cn";
import { IconoCerrar } from "./iconos";

interface PropsDialogo {
  abierto: boolean;
  onCerrar: () => void;
  titulo: ReactNode;
  descripcion?: ReactNode;
  children: ReactNode;
  /** Botones del pie. */
  pie?: ReactNode;
  ancho?: "sm" | "md" | "lg";
  /** Impide cerrar con Esc o el fondo (p. ej. mientras se envía). */
  bloqueado?: boolean;
}

const ANCHOS = { sm: "sm:max-w-md", md: "sm:max-w-lg", lg: "sm:max-w-2xl" };

/**
 * Diálogo modal sobre el elemento nativo <dialog>: el navegador gestiona el
 * foco atrapado, Esc y el fondo inerte. En móvil se muestra como hoja inferior.
 */
export function Dialogo({
  abierto,
  onCerrar,
  titulo,
  descripcion,
  children,
  pie,
  ancho = "md",
  bloqueado = false,
}: PropsDialogo) {
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();
  const idDescripcion = useId();

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (abierto && !dialogo.open) dialogo.showModal();
    if (!abierto && dialogo.open) dialogo.close();
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      aria-describedby={descripcion ? idDescripcion : undefined}
      onCancel={(e) => {
        e.preventDefault();
        if (!bloqueado) onCerrar();
      }}
      onClick={(e) => {
        // Clic en el fondo (fuera del panel).
        if (e.target === ref.current && !bloqueado) onCerrar();
      }}
      className={cn(
        "m-0 mt-auto w-full max-w-none bg-transparent p-0 backdrop:bg-stone-950/40 backdrop:backdrop-blur-[2px]",
        "sm:m-auto sm:w-[calc(100%-2rem)]",
        ANCHOS[ancho],
      )}
    >
      {abierto && (
        <div className="flex max-h-[90dvh] flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl">
          <div className="flex items-start justify-between gap-4 border-b border-stone-100 px-5 py-4">
            <div className="min-w-0">
              <h2 id={idTitulo} className="text-lg font-semibold text-stone-900">
                {titulo}
              </h2>
              {descripcion && (
                <div id={idDescripcion} className="mt-1 text-sm text-stone-600">
                  {descripcion}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onCerrar}
              disabled={bloqueado}
              className="-m-1.5 rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-800 disabled:opacity-40"
              aria-label="Cerrar"
            >
              <IconoCerrar />
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-4">{children}</div>
          {pie && (
            <div className="flex flex-col-reverse gap-2 border-t border-stone-100 bg-stone-50/60 px-5 py-3.5 sm:flex-row sm:justify-end">
              {pie}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}

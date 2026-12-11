import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

export type VarianteBoton = "primario" | "secundario" | "peligro" | "fantasma";
export type TamanoBoton = "sm" | "md";

const VARIANTES: Record<VarianteBoton, string> = {
  primario:
    "bg-marca-700 text-white shadow-sm hover:bg-marca-800 active:bg-marca-900 disabled:bg-marca-700/60",
  secundario:
    "bg-white text-stone-800 ring-1 ring-stone-300 ring-inset shadow-sm hover:bg-stone-50 disabled:text-stone-400",
  peligro:
    "bg-rose-700 text-white shadow-sm hover:bg-rose-800 disabled:bg-rose-700/60",
  fantasma: "text-stone-700 hover:bg-stone-200/60 disabled:text-stone-400",
};

const TAMANOS: Record<TamanoBoton, string> = {
  sm: "h-8 gap-1.5 px-3 text-sm",
  md: "h-10 gap-2 px-4 text-sm",
};

export function clasesBoton(
  variante: VarianteBoton = "primario",
  tamano: TamanoBoton = "md",
  extra?: string,
) {
  return cn(
    "inline-flex shrink-0 items-center justify-center rounded-lg font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed",
    VARIANTES[variante],
    TAMANOS[tamano],
    extra,
  );
}

interface PropsBoton extends ComponentProps<"button"> {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
  cargando?: boolean;
  icono?: ReactNode;
}

export function Boton({
  variante,
  tamano,
  cargando = false,
  icono,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: PropsBoton) {
  return (
    <button
      type={type}
      className={clasesBoton(variante, tamano, className)}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      {...props}
    >
      {cargando ? <Spinner /> : icono}
      {children}
    </button>
  );
}

interface PropsEnlace extends ComponentProps<typeof Link> {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
  icono?: ReactNode;
}

export function BotonEnlace({
  variante,
  tamano,
  icono,
  className,
  children,
  ...props
}: PropsEnlace) {
  return (
    <Link className={clasesBoton(variante, tamano, className)} {...props}>
      {icono}
      {children}
    </Link>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent",
        className,
      )}
    />
  );
}

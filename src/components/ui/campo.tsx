import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "./cn";

export const clasesControl = cn(
  "block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-stone-900 shadow-sm ring-1 ring-stone-300 ring-inset",
  "placeholder:text-stone-400 focus:ring-2 focus:ring-marca-600 focus:outline-none",
  "disabled:bg-stone-100 disabled:text-stone-500 aria-invalid:ring-rose-500",
);

interface PropsCampo {
  etiqueta: ReactNode;
  /** Texto de ayuda bajo el control. */
  ayuda?: ReactNode;
  error?: string;
  obligatorio?: boolean;
  className?: string;
  children: (props: {
    id: string;
    "aria-describedby"?: string;
    "aria-invalid"?: boolean;
  }) => ReactNode;
}

/** Etiqueta + control + ayuda/error, enlazados con id y aria-describedby. */
export function Campo({
  etiqueta,
  ayuda,
  error,
  obligatorio,
  className,
  children,
}: PropsCampo) {
  const id = useId();
  const idAyuda = `${id}-ayuda`;
  const idError = `${id}-error`;
  const describedBy =
    [error ? idError : null, ayuda ? idAyuda : null]
      .filter(Boolean)
      .join(" ") || undefined;
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-medium text-stone-800">
        {etiqueta}
        {obligatorio && (
          <span className="text-rose-600" aria-hidden>
            {" "}
            *
          </span>
        )}
      </label>
      {children({
        id,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
      })}
      {ayuda && !error && (
        <p id={idAyuda} className="text-xs text-stone-500">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={idError} className="text-xs font-medium text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}

export function Entrada({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(clasesControl, "h-10", className)} {...props} />;
}

export function Selector({ className, ...props }: ComponentProps<"select">) {
  return (
    <select className={cn(clasesControl, "h-10 pr-8", className)} {...props} />
  );
}

export function AreaTexto({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(clasesControl, className)} rows={3} {...props} />;
}

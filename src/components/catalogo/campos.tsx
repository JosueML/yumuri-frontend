"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { clasesControl } from "../ui/campo";
import { cn } from "../ui/cn";

/** Casilla con título y explicación, para opciones sí/no del catálogo. */
export function CampoCasilla({
  etiqueta,
  ayuda,
  checked,
  onChange,
  disabled,
}: {
  etiqueta: string;
  ayuda?: ReactNode;
  checked: boolean;
  onChange: (valor: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-lg p-3 ring-1 ring-inset transition-colors",
        checked ? "bg-marca-50/60 ring-marca-300" : "ring-stone-200 hover:bg-stone-50",
      )}
    >
      <input
        id={id}
        type="checkbox"
        className="mt-0.5 size-4 accent-marca-700"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        aria-describedby={ayuda ? `${id}-ayuda` : undefined}
      />
      <span className="min-w-0">
        <span className="block text-sm font-medium text-stone-900">{etiqueta}</span>
        {ayuda && (
          <span id={`${id}-ayuda`} className="block text-xs text-stone-500">
            {ayuda}
          </span>
        )}
      </span>
    </label>
  );
}

/** Entrada de importe en USD con el símbolo delante. */
export function EntradaPrecio({
  className,
  ...props
}: ComponentProps<"input">) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-stone-500" aria-hidden>
        $
      </span>
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        className={cn(clasesControl, "pl-7 tabular", className)}
        {...props}
      />
    </div>
  );
}

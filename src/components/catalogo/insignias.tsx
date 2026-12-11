import { cn } from "../ui/cn";

export function InsigniaInactiva({ femenino = true }: { femenino?: boolean }) {
  return (
    <span className="inline-flex items-center rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600 ring-1 ring-inset ring-stone-200">
      {femenino ? "Inactiva" : "Inactivo"}
    </span>
  );
}

export function CodigoComida({ codigo, className }: { codigo: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex min-w-9 items-center justify-center rounded-md bg-marca-50 px-1.5 py-0.5 font-mono text-xs font-semibold text-marca-800 ring-1 ring-inset ring-marca-200",
        className,
      )}
    >
      {codigo}
    </span>
  );
}

import type { EstadoReserva } from "@/lib/api/tipos";
import { ESTILO_ESTADO, NOMBRE_ESTADO } from "@/lib/reservas/estados";
import { cn } from "../ui/cn";

export function InsigniaEstado({ estado, className }: { estado: EstadoReserva; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        ESTILO_ESTADO[estado],
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current opacity-70" />
      {NOMBRE_ESTADO[estado]}
    </span>
  );
}

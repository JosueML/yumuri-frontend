import type { Rol } from "@/lib/api/tipos";
import { NOMBRE_ROL } from "@/lib/permisos";
import { cn } from "../ui/cn";

const ESTILO: Record<Rol, string> = {
  admin: "bg-marca-50 text-marca-800 ring-marca-200",
  staff: "bg-sky-50 text-sky-800 ring-sky-200",
  viewer: "bg-stone-100 text-stone-700 ring-stone-200",
};

export function InsigniaRol({ rol }: { rol: Rol }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", ESTILO[rol])}>
      {NOMBRE_ROL[rol]}
    </span>
  );
}

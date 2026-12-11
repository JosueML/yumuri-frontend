"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "../ui/cn";

export function NavegacionPublica({ enlaces }: { enlaces: { href: string; texto: string }[] }) {
  const ruta = usePathname();
  if (enlaces.length === 0) return null;
  return (
    <nav aria-label="Secciones" className="flex gap-1 text-sm">
      {enlaces.map((e) => {
        const activo = ruta === e.href;
        return (
          <Link
            key={e.href}
            href={e.href}
            aria-current={activo ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-1.5 font-medium transition-colors",
              activo ? "bg-white/15 text-white" : "text-marca-200 hover:bg-white/10 hover:text-white",
            )}
          >
            {e.texto}
          </Link>
        );
      })}
    </nav>
  );
}

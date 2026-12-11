import type { Metadata } from "next";
import { BotonEnlace } from "@/components/ui/boton";
import { IconoHoja } from "@/components/ui/iconos";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NoEncontrado() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center">
      <span className="flex size-12 items-center justify-center rounded-xl bg-marca-900 text-amber-200">
        <IconoHoja />
      </span>
      <div className="space-y-2">
        <p className="text-sm font-semibold text-marca-700">Error 404</p>
        <h1 className="text-2xl font-semibold text-stone-900">Página no encontrada</h1>
        <p className="max-w-sm text-sm text-stone-600">
          La dirección no existe o se ha movido. Revisa el enlace o vuelve al inicio.
        </p>
      </div>
      <BotonEnlace href="/">Ir al inicio</BotonEnlace>
    </main>
  );
}

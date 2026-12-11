import type { Metadata } from "next";
import { AccesosIglesias } from "@/components/publico/accesos-iglesias";
import { Alerta } from "@/components/ui/alerta";
import { IconoHoja } from "@/components/ui/iconos";
import { destinoSeguro } from "@/lib/destino";
import { accesosPublicos } from "@/lib/publico/accesos";
import { configuracionPublica } from "@/lib/publico/servidor";
import { FormularioLogin } from "./formulario-login";

export const metadata: Metadata = { title: "Iniciar sesión" };

const AVISOS: Record<string, { tipo: "aviso" | "exito"; texto: string }> = {
  expirada: {
    tipo: "aviso",
    texto: "Tu sesión ha caducado o ya no es válida. Vuelve a iniciar sesión.",
  },
  salida: { tipo: "exito", texto: "Has cerrado la sesión." },
};

export default async function PaginaLogin({ searchParams }: PageProps<"/login">) {
  const { motivo, next } = await searchParams;
  const aviso = typeof motivo === "string" ? AVISOS[motivo] : undefined;
  // Si la API no responde, `configuracionPublica` devuelve null y no se ofrecen
  // los accesos públicos (igual que la navegación del layout público).
  const accesos = accesosPublicos(await configuracionPublica());

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <div className="relative hidden overflow-hidden bg-marca-950 lg:block">
        <div
          aria-hidden
          className="absolute inset-0 opacity-40 [background:radial-gradient(60%_50%_at_20%_20%,var(--color-marca-600),transparent),radial-gradient(50%_40%_at_80%_90%,var(--color-amber-700),transparent)]"
        />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <span className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg bg-amber-200 text-marca-900">
              <IconoHoja />
            </span>
            <span className="font-semibold">Campamento Yumuri</span>
          </span>
          <div className="max-w-md space-y-4">
            <p className="text-3xl leading-tight font-semibold text-balance">
              Reservas, habitaciones y comidas del campamento, en un solo lugar.
            </p>
            <p className="text-marca-200">
              Panel para el equipo: solicitudes de las iglesias, calendario de ocupación y catálogo.
            </p>
          </div>
          <p className="text-sm text-marca-300">
            El inicio de sesión es solo para el personal del campamento. Las iglesias solicitan su reserva sin cuenta.
          </p>
        </div>
      </div>

      <main className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm space-y-8">
          <div className="space-y-2">
            <span className="flex size-11 items-center justify-center rounded-xl bg-marca-900 text-amber-200 lg:hidden">
              <IconoHoja />
            </span>
            <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
              Iniciar sesión
            </h1>
            <p className="text-sm text-stone-600">
              Entra con el email y la contraseña que te dio el administrador.
            </p>
          </div>
          {aviso && <Alerta tipo={aviso.tipo}>{aviso.texto}</Alerta>}
          <FormularioLogin siguiente={destinoSeguro(next)} />
          <AccesosIglesias accesos={accesos} />
        </div>
      </main>
    </div>
  );
}

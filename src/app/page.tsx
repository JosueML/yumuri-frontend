import { apiUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

async function estadoApi(): Promise<"ok" | "error"> {
  try {
    const res = await fetch(`${apiUrl()}/health`, { cache: "no-store" });
    return res.ok ? "ok" : "error";
  } catch {
    return "error";
  }
}

export default async function Inicio() {
  const estado = await estadoApi();
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-4 py-12">
      <p className="text-sm font-medium tracking-wide text-marca-600 uppercase">
        Campamento Yumuri
      </p>
      <h1 className="text-3xl font-semibold text-stone-900">
        Panel de reservas
      </h1>
      <p className="text-stone-600">
        Proyecto base en Next.js. Las pantallas llegan en las siguientes fases.
      </p>
      <p
        role="status"
        className={
          estado === "ok"
            ? "rounded-lg bg-marca-50 px-4 py-3 text-marca-800"
            : "rounded-lg bg-rose-50 px-4 py-3 text-rose-800"
        }
      >
        {estado === "ok" ? "API conectada" : "No se pudo conectar con la API"}
      </p>
    </main>
  );
}

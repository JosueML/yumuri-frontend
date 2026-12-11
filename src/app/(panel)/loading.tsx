import { Spinner } from "@/components/ui/boton";

export default function Cargando() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div role="status" className="flex items-center gap-2 text-sm text-stone-500">
        <Spinner />
        Cargando…
      </div>
      <div className="h-8 w-56 animate-pulse rounded-lg bg-stone-200" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-stone-200/70" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-xl bg-stone-200/60" />
    </div>
  );
}

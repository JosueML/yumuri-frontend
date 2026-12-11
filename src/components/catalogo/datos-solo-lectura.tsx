/** Lista término/valor para quien solo puede consultar el catálogo. */
export function DatosSoloLectura({ datos }: { datos: [string, string][] }) {
  return (
    <dl className="divide-y divide-stone-100">
      {datos.map(([termino, valor]) => (
        <div key={termino} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-3 sm:gap-4">
          <dt className="text-sm text-stone-500">{termino}</dt>
          <dd className="text-sm text-stone-900 sm:col-span-2">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

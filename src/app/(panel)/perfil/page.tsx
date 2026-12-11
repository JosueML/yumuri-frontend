import type { Metadata } from "next";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { CabeceraTarjeta, Tarjeta } from "@/components/ui/tarjeta";
import { cargar } from "@/lib/acciones";
import { authApi } from "@/lib/api/endpoints";
import { formatearFechaHora } from "@/lib/formato";
import { DESCRIPCION_ROL, NOMBRE_ROL } from "@/lib/permisos";
import { FormularioPassword } from "./formulario-password";

export const metadata: Metadata = { title: "Mi perfil" };

export default async function PaginaPerfil() {
  const yo = await cargar(authApi.yo);
  const datos: Array<[string, string]> = [
    ["Nombre", yo.nombre || "—"],
    ["Email", yo.email],
    ["Rol", `${NOMBRE_ROL[yo.rol]} · ${DESCRIPCION_ROL[yo.rol]}`],
    ["Cuenta creada", yo.fechaCreacion ? formatearFechaHora(yo.fechaCreacion) : "—"],
  ];

  return (
    <>
      <EncabezadoPagina titulo="Mi perfil" descripcion="Tus datos de acceso al panel." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Tarjeta>
          <CabeceraTarjeta titulo="Datos de la cuenta" descripcion="Solo un administrador puede cambiarlos." />
          <dl className="divide-y divide-stone-100">
            {datos.map(([termino, valor]) => (
              <div key={termino} className="grid gap-1 px-4 py-3 sm:grid-cols-3 sm:px-5">
                <dt className="text-sm text-stone-500">{termino}</dt>
                <dd className="text-sm font-medium break-words text-stone-900 sm:col-span-2">{valor}</dd>
              </div>
            ))}
          </dl>
        </Tarjeta>
        <Tarjeta>
          <CabeceraTarjeta titulo="Cambiar contraseña" />
          <div className="p-4 sm:p-5">
            <FormularioPassword />
          </div>
        </Tarjeta>
      </div>
    </>
  );
}

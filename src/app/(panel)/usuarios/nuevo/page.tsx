import type { Metadata } from "next";
import { FormularioUsuario } from "@/components/usuarios/formulario-usuario";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { Tarjeta } from "@/components/ui/tarjeta";
import { PERMISOS } from "@/lib/permisos";
import { exigirRol } from "@/lib/sesion";

export const metadata: Metadata = { title: "Nuevo usuario" };

export default async function Pagina() {
  await exigirRol(PERMISOS.gestionarUsuarios);
  return (
    <div className="mx-auto max-w-3xl">
      <EncabezadoPagina
        titulo="Nuevo usuario"
        descripcion="La persona podrá entrar con este email y contraseña, y cambiar la contraseña desde Mi perfil."
        volver={{ href: "/usuarios", texto: "Usuarios" }}
      />
      <Tarjeta className="p-4 sm:p-6">
        <FormularioUsuario />
      </Tarjeta>
    </div>
  );
}

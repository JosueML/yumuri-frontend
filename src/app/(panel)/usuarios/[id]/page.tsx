import type { Metadata } from "next";
import { ListaCambios } from "@/components/historial/lista-cambios";
import { InsigniaRol } from "@/components/usuarios/insignia-rol";
import { FormularioUsuario } from "@/components/usuarios/formulario-usuario";
import { Alerta } from "@/components/ui/alerta";
import { EliminarElemento } from "@/components/ui/eliminar-elemento";
import { EncabezadoPagina } from "@/components/ui/encabezado";
import { CabeceraTarjeta, Tarjeta } from "@/components/ui/tarjeta";
import { cargar } from "@/lib/acciones";
import { historialApi, usuariosApi } from "@/lib/api/endpoints";
import { formatearFechaHora } from "@/lib/formato";
import { idDeRuta } from "@/lib/id-ruta";
import { PERMISOS } from "@/lib/permisos";
import { exigirRol } from "@/lib/sesion";
import { eliminarUsuario } from "../acciones";

export async function generateMetadata({ params }: PageProps<"/usuarios/[id]">): Promise<Metadata> {
  return { title: `Usuario #${(await params).id}` };
}

export default async function Pagina({ params }: PageProps<"/usuarios/[id]">) {
  const yo = await exigirRol(PERMISOS.gestionarUsuarios);
  const id = idDeRuta((await params).id);
  const [usuario, historial] = await Promise.all([
    cargar((c) => usuariosApi.obtener(c, id)),
    cargar((c) => historialApi.listar(c, { entidad: "usuario", entidadId: id })),
  ]);
  const esYo = usuario.id === yo.id;

  return (
    <>
      <EncabezadoPagina
        titulo={usuario.nombre || usuario.email}
        volver={{ href: "/usuarios", texto: "Usuarios" }}
        etiqueta={<InsigniaRol rol={usuario.rol} />}
        descripcion={usuario.nombre ? usuario.email : undefined}
        acciones={
          !esYo && (
            <EliminarElemento
              id={usuario.id}
              nombre={usuario.nombre || usuario.email}
              tipo="el usuario"
              accion={eliminarUsuario}
              volverA="/usuarios"
              descripcion={
                <>
                  <strong className="font-semibold text-stone-800">{usuario.email}</strong> no podrá volver a entrar. Su
                  historial se conserva y el email no se podrá reutilizar para otro usuario.
                </>
              }
            />
          )
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {esYo && (
            <Alerta tipo="info">
              Este es tu usuario. No puedes eliminarlo; para cambiar tu contraseña también puedes usar Mi perfil.
            </Alerta>
          )}
          <Tarjeta>
            <CabeceraTarjeta
              titulo="Datos del usuario"
              descripcion={usuario.fechaModificacion && `Última modificación: ${formatearFechaHora(usuario.fechaModificacion)}`}
            />
            <div className="p-4 sm:p-5">
              <FormularioUsuario usuario={usuario} esYo={esYo} />
            </div>
          </Tarjeta>
        </div>
        <Tarjeta>
          <CabeceraTarjeta titulo="Historial" descripcion="Cambios en este usuario" />
          <div className="p-4 sm:p-5">
            {historial.length === 0 ? (
              <p className="text-sm text-stone-500">Sin cambios registrados.</p>
            ) : (
              <ListaCambios cambios={historial} mostrarEntidad={false} visibles={6} />
            )}
          </div>
        </Tarjeta>
      </div>
    </>
  );
}

import { notFound } from "next/navigation";
import { Formulario } from "@/componentes/formulario";
import { Aviso, Panel, Titulo } from "@/componentes/ui";
import { api, ApiError } from "@/lib/api";
import { fechaHora } from "@/lib/fechas";
import type { Sede, Usuario } from "@/lib/tipos";
import { exigirPermiso } from "@/lib/usuario";
import { desbloquearUsuario, editarUsuario, restablecerPassword } from "../acciones";
import { CampoPasswordTemporal, FormularioUsuario } from "../campos-usuario";
import { estaBloqueado } from "../estado-usuario";

export default async function EditarUsuario({ params }: PageProps<"/usuarios/[id]">) {
  const { id } = await params;
  const yo = await exigirPermiso("usuarios", "gestionar");
  const [usuario, sedes] = await Promise.all([
    api<Usuario>(`/usuarios/${encodeURIComponent(id)}`).catch(noEncontrado),
    api<Sede[]>("/sedes"),
  ]);
  return (
    <div className="max-w-md">
      <Titulo>{usuario.nombre}</Titulo>
      <div className="flex flex-col gap-6">
        {usuario.bloqueadoHasta && estaBloqueado(usuario) && (
          <Panel titulo="Cuenta bloqueada">
            <div className="flex flex-col gap-4">
              <Aviso tipo="error">
                Falló 5 veces la contraseña. Bloqueada hasta:{" "}
                {fechaHora(usuario.bloqueadoHasta)}
              </Aviso>
              <Formulario
                accion={desbloquearUsuario.bind(null, id)}
                enviar="Desbloquear ahora"
                variante="secundario"
              />
            </div>
          </Panel>
        )}
        <Panel>
          <FormularioUsuario
            accion={editarUsuario.bind(null, id)}
            sedes={sedes}
            usuario={usuario}
          />
        </Panel>
        {id !== yo.id && (
          <Panel titulo="Restablecer contraseña">
            <Formulario
              accion={restablecerPassword.bind(null, id)}
              enviar="Poner contraseña temporal"
              variante="secundario"
            >
              <CampoPasswordTemporal />
            </Formulario>
          </Panel>
        )}
      </div>
    </div>
  );
}

function noEncontrado(error: unknown): never {
  if (error instanceof ApiError && [400, 404].includes(error.status)) notFound();
  throw error;
}

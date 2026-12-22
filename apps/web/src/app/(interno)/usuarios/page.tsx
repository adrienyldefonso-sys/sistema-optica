import Link from "next/link";
import { claseBoton, Etiqueta, Tabla, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { fechaHora } from "@/lib/fechas";
import { ROLES, type Usuario } from "@/lib/tipos";
import { exigirPermiso } from "@/lib/usuario";
import { EstadoUsuario } from "./estado-usuario";

export default async function Usuarios() {
  await exigirPermiso("usuarios");
  const usuarios = await api<Usuario[]>("/usuarios");
  return (
    <>
      <Titulo
        accion={
          <Link href="/usuarios/nuevo" className={claseBoton()}>
            Nuevo usuario
          </Link>
        }
      >
        Usuarios
      </Titulo>
      <Tabla columnas={["Nombre", "Rol", "Sede", "Último acceso", "Estado"]}>
        {usuarios.map((usuario) => (
          <tr key={usuario.id}>
            <td>
              <Link
                href={`/usuarios/${usuario.id}`}
                className="font-medium text-marca underline underline-offset-4"
              >
                {usuario.nombre}
              </Link>
              <span className="block text-sm text-tenue">{usuario.email}</span>
            </td>
            <td>{ROLES[usuario.rol]}</td>
            <td>{usuario.sede.nombre}</td>
            <td>
              {usuario.ultimoAcceso ? (
                fechaHora(usuario.ultimoAcceso)
              ) : (
                <Etiqueta>Nunca</Etiqueta>
              )}
            </td>
            <td>
              <EstadoUsuario usuario={usuario} />
            </td>
          </tr>
        ))}
      </Tabla>
    </>
  );
}

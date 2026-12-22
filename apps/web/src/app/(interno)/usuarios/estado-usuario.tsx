import { Etiqueta } from "@/componentes/ui";
import type { Usuario } from "@/lib/tipos";

export const estaBloqueado = ({ bloqueadoHasta }: Usuario) =>
  bloqueadoHasta !== null && new Date(bloqueadoHasta) > new Date();

export function EstadoUsuario({ usuario }: { usuario: Usuario }) {
  if (!usuario.activo) return <Etiqueta>Inactivo</Etiqueta>;
  if (estaBloqueado(usuario)) return <Etiqueta tono="error">Bloqueado</Etiqueta>;
  return <Etiqueta tono="exito">Activo</Etiqueta>;
}

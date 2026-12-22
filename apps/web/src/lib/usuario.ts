import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { api } from "./api";
import type { Accion, Modulo, UsuarioSesion } from "./tipos";

/** El usuario de la sesión. Se pide a la API una sola vez por petición. */
export const usuarioActual = cache(() => api<UsuarioSesion>("/auth/yo"));

/** Para páginas que cualquier usuario con sesión puede abrir. */
export async function exigirUsuario() {
  const usuario = await usuarioActual();
  if (usuario.debeCambiarPassword) redirect("/cuenta");
  return usuario;
}

/**
 * Primera línea de toda página de un módulo. La API vuelve a comprobar el
 * permiso en cada petición; esto evita mostrar una pantalla que no servirá.
 */
export async function exigirPermiso(modulo: Modulo, accion: Accion = "ver") {
  const usuario = await exigirUsuario();
  if (!puede(usuario, modulo, accion)) notFound();
  return usuario;
}

export function puede(
  { permisos }: UsuarioSesion,
  modulo: Modulo,
  accion: Accion = "ver",
) {
  return permisos[modulo] === "gestionar" || permisos[modulo] === accion;
}

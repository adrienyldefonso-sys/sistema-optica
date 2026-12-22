"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { estadoDeError, textos, type Estado } from "@/lib/formularios";

const CAMPOS = ["nombre", "email", "rol", "sedeId"];

export async function crearUsuario(_: Estado, datos: FormData): Promise<Estado> {
  const valores = textos(datos, ...CAMPOS);
  const { password } = textos(datos, "password");
  try {
    await api("/usuarios", { method: "POST", body: { ...valores, password } });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  redirect("/usuarios");
}

export async function editarUsuario(
  id: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(datos, ...CAMPOS, "estado");
  const { estado, ...cambios } = valores;
  try {
    await api(`/usuarios/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: { ...cambios, activo: estado === "activo" },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  revalidatePath("/usuarios", "layout");
  return { exito: "Cambios guardados." };
}

export async function restablecerPassword(
  id: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  try {
    await api(`/usuarios/${encodeURIComponent(id)}/restablecer-password`, {
      method: "POST",
      body: textos(datos, "password"),
    });
  } catch (error) {
    return estadoDeError(error);
  }
  revalidatePath("/usuarios", "layout");
  return { exito: "Contraseña temporal guardada. Se cerraron sus sesiones." };
}

export async function desbloquearUsuario(id: string): Promise<Estado> {
  try {
    await api(`/usuarios/${encodeURIComponent(id)}/desbloquear`, { method: "POST" });
  } catch (error) {
    return estadoDeError(error);
  }
  revalidatePath("/usuarios", "layout");
  return {};
}

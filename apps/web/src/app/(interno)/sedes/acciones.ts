"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/lib/api";
import { estadoDeError, textos, type Estado } from "@/lib/formularios";

export async function crearSede(_: Estado, datos: FormData): Promise<Estado> {
  const valores = textos(datos, "nombre", "direccion");
  try {
    await api("/sedes", {
      method: "POST",
      body: { nombre: valores.nombre, direccion: valores.direccion || null },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  revalidatePath("/sedes");
  return { exito: "Sede creada." };
}

export async function editarSede(
  id: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(datos, "nombre", "direccion", "estado");
  try {
    await api(`/sedes/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: {
        nombre: valores.nombre,
        direccion: valores.direccion || null,
        activa: valores.estado === "activa",
      },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  revalidatePath("/sedes");
  return { exito: "Cambios guardados." };
}

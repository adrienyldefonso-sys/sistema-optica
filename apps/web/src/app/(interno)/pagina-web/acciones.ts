"use server";

import { updateTag } from "next/cache";
import { api } from "@/lib/api";
import { estadoDeError, textos, type Estado } from "@/lib/formularios";
import { ETIQUETA_WEB } from "@/lib/optica";

export async function guardarConfiguracion(_: Estado, datos: FormData): Promise<Estado> {
  const valores = textos(
    datos,
    "telefono",
    "whatsapp",
    "email",
    "horario",
    "mapa",
    "marcas",
    "facebook",
    "instagram",
    "tiktok",
    "duracionCita",
    "mostrarPrecios",
  );
  try {
    await api("/web/configuracion", {
      method: "PUT",
      body: {
        ...valores,
        marcas: valores.marcas.split("\n").map((m) => m.trim()).filter(Boolean),
        duracionCita: Number(valores.duracionCita),
        mostrarPrecios: valores.mostrarPrecios === "on",
      },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  updateTag(ETIQUETA_WEB);
  return { exito: "Guardado. La web ya muestra los cambios.", valores };
}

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
    "facebook",
    "instagram",
    "tiktok",
    "duracionCita",
    "reservas",
    "mostrarPrecios",
  );
  try {
    await api("/web/configuracion", {
      method: "PUT",
      body: {
        ...valores,
        duracionCita: Number(valores.duracionCita),
        reservas: valores.reservas === "on",
        mostrarPrecios: valores.mostrarPrecios === "on",
      },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  updateTag(ETIQUETA_WEB);
  return { exito: "Guardado. La web ya muestra los cambios.", valores };
}

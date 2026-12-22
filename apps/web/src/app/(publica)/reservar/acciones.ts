"use server";

import { refresh } from "next/cache";
import { ApiError, apiPublica } from "@/lib/api";
import { diaDe, diaLargo, horaDe } from "@/lib/fechas";
import { estadoDeError, textos, type Estado } from "@/lib/formularios";
import { visitante } from "@/lib/optica";

export async function reservarCita(_: Estado, datos: FormData): Promise<Estado> {
  const valores = textos(datos, "inicio", "nombre", "telefono", "email", "motivo", "consentimiento");
  if (!valores.inicio) return { error: "Elige un día y una hora.", valores };
  let cita: { inicio: string; sede: { direccion: string | null } };
  try {
    cita = await apiPublica("/publico/citas", {
      method: "POST",
      body: { ...valores, consentimiento: valores.consentimiento === "on" },
      visitante: await visitante(),
    });
  } catch (error) {
    // Alguien tomó la hora: se vuelven a pedir las que quedan.
    if (error instanceof ApiError && error.status === 409) refresh();
    return estadoDeError(error, valores);
  }
  const lugar = cita.sede.direccion ? ` Te esperamos en ${cita.sede.direccion}.` : "";
  return {
    exito: `Recibimos tu solicitud para el ${diaLargo(diaDe(cita.inicio))}, ${horaDe(cita.inicio)} La óptica te llamará para confirmarla.${lugar}`,
  };
}

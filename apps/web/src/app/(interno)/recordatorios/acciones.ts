"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/lib/api";
import { estadoDeError, type Estado } from "@/lib/formularios";

export async function procesarRecordatorios(): Promise<Estado> {
  let nuevos: number;
  try {
    ({ nuevos } = await api<{ nuevos: number }>("/recordatorios/procesar", { method: "POST" }));
  } catch (error) {
    return estadoDeError(error);
  }
  revalidatePath("/recordatorios");
  if (nuevos === 0) return { exito: "Revisado: no hay a quién avisar por ahora." };
  return { exito: nuevos === 1 ? "Se armó 1 aviso nuevo." : `Se armaron ${nuevos} avisos nuevos.` };
}

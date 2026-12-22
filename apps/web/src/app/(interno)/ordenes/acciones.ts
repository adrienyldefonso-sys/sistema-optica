"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/lib/api";
import { estadoDeError, numero, textos, type Estado } from "@/lib/formularios";
import type { EstadoOrden } from "@/lib/ventas";

const ruta = (id: string) => `/ordenes/${encodeURIComponent(id)}`;

export async function cambiarEstado(
  id: string,
  estado: EstadoOrden,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(datos, "nota");
  return enviar(`${ruta(id)}/estado`, "POST", { estado, ...valores }, valores);
}

export async function editarOrden(
  id: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(datos, "fechaPrometida", "laboratorioId", "observaciones");
  const body = { ...valores, laboratorioId: valores.laboratorioId || null };
  return enviar(ruta(id), "PATCH", body, valores, "Cambios guardados.");
}

export async function guardarCostos(
  id: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = Object.fromEntries(
    [...datos].flatMap(([campo, valor]) =>
      campo.startsWith("costo:") ? [[campo, String(valor)]] : [],
    ),
  );
  const costos = Object.entries(valores).map(([campo, texto]) => ({
    lineaId: campo.slice("costo:".length),
    costoUnitario: numero(texto),
  }));
  return enviar(`${ruta(id)}/costos`, "PUT", { costos }, valores, "Costo guardado.");
}

async function enviar(
  destino: string,
  method: "POST" | "PUT" | "PATCH",
  body: object,
  valores: Record<string, string>,
  exito?: string,
): Promise<Estado> {
  try {
    await api(destino, { method, body });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  revalidatePath("/", "layout");
  return { exito };
}

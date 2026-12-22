"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import type { Comprobante } from "@/lib/facturacion";
import { estadoDeError, textos, type Estado } from "@/lib/formularios";

const refrescar = () => revalidatePath("/facturacion", "layout");
const rutaDe = (id: string) => `/comprobantes/${encodeURIComponent(id)}`;

export async function emitirComprobante(
  ventaId: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(datos, "tipo", "documento", "numero", "nombre", "direccion");
  const { tipo, documento, numero, nombre, direccion } = valores;
  let emitido: Comprobante;
  try {
    emitido = await api("/comprobantes", {
      method: "POST",
      body: {
        tipo,
        ventaId,
        cliente:
          tipo === "FACTURA"
            ? { numero, nombre, direccion }
            : documento === "0"
              ? { documento }
              : { documento, numero, nombre },
      },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  refrescar();
  redirect(`/facturacion/${emitido.id}`);
}

export async function emitirNota(id: string, anular: boolean): Promise<Estado> {
  let nota: Comprobante;
  try {
    nota = await api(`${rutaDe(id)}/notas`, { method: "POST", body: { anular } });
  } catch (error) {
    return estadoDeError(error);
  }
  refrescar();
  redirect(`/facturacion/${nota.id}`);
}

export async function reintentarEnvio(id: string): Promise<Estado> {
  let comprobante: Comprobante;
  try {
    comprobante = await api(`${rutaDe(id)}/reintentar`, { method: "POST" });
  } catch (error) {
    return estadoDeError(error);
  }
  refrescar();
  return comprobante.estado === "PENDIENTE"
    ? { error: "Todavía no hay respuesta. El sistema seguirá intentando solo." }
    : {};
}

export async function guardarDatosFiscales(_: Estado, datos: FormData): Promise<Estado> {
  const valores = textos(
    datos,
    "ruc",
    "razonSocial",
    "nombreComercial",
    "direccion",
    "ubigeo",
  );
  try {
    await api("/comprobantes/datos-fiscales", { method: "PUT", body: valores });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  refrescar();
  return { exito: "Datos guardados. Se usarán en los próximos comprobantes.", valores };
}

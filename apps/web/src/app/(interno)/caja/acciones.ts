"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { estadoDeError, numero, textos, type Estado } from "@/lib/formularios";
import type { CajaDetalle } from "@/lib/ventas";

/** Abrir o cerrar la caja cambia también lo que se puede cobrar en ventas. */
const refrescar = () => revalidatePath("/", "layout");

export async function abrirCaja(_: Estado, datos: FormData): Promise<Estado> {
  const valores = textos(datos, "montoInicial");
  try {
    await api("/caja/abrir", {
      method: "POST",
      body: { montoInicial: numero(valores.montoInicial) },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  refrescar();
  return {};
}

export async function moverCaja(_: Estado, datos: FormData): Promise<Estado> {
  const valores = textos(datos, "tipo", "monto", "concepto");
  try {
    await api("/caja/movimientos", {
      method: "POST",
      body: { ...valores, monto: numero(valores.monto) },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  refrescar();
  return { exito: "Movimiento registrado." };
}

export async function cerrarCaja(_: Estado, datos: FormData): Promise<Estado> {
  const valores = textos(datos, "montoArqueo", "observaciones");
  let caja: CajaDetalle;
  try {
    caja = await api("/caja/cerrar", {
      method: "POST",
      body: { ...valores, montoArqueo: numero(valores.montoArqueo) },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  refrescar();
  redirect(`/caja/${caja.id}`);
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import type { Articulo } from "@/lib/articulos";
import { estadoDeError, numero, textos, type Estado } from "@/lib/formularios";

const ruta = (id: string) => `/articulos/${encodeURIComponent(id)}`;

const CAMPOS = [
  "tipo",
  "marca",
  "modelo",
  "color",
  "material",
  "talla",
  "graduacion",
  "codigoBarras",
  "precio",
  "stockMinimo",
  "porLote",
  "activo",
];

/** Alta (sin `id`) y edición. */
export async function guardarArticulo(
  id: string | null,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(datos, ...CAMPOS);
  const { tipo, porLote, activo, ...resto } = valores;
  const comunes = {
    ...resto,
    precio: numero(valores.precio),
    stockMinimo: numero(valores.stockMinimo) ?? 0,
  };
  let articulo: Articulo;
  try {
    articulo = id
      ? await api(ruta(id), { method: "PUT", body: { ...comunes, activo: activo === "on" } })
      : await api("/articulos", {
          method: "POST",
          body: { ...comunes, tipo, porLote: porLote === "on" },
        });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  revalidatePath("/inventario", "layout");
  redirect(`/inventario/articulos/${articulo.id}`);
}

export async function ingresarArticulo(
  id: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(
    datos,
    "cantidad",
    "costoUnitario",
    "proveedorId",
    "documento",
    "lote",
    "vence",
  );
  return registrar(id, "ingresos", valores, "Ingreso registrado.", {
    cantidad: numero(valores.cantidad),
    costoUnitario: numero(valores.costoUnitario),
    proveedorId: valores.proveedorId === "inicial" ? null : valores.proveedorId,
    documento: valores.documento,
    lote: valores.lote ? { codigo: valores.lote, vence: valores.vence } : null,
  });
}

export async function retirarArticulo(
  id: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(datos, "tipo", "cantidad", "motivo", "loteId");
  return registrar(id, "salidas", valores, "Salida registrada.", {
    ...valores,
    cantidad: numero(valores.cantidad),
    loteId: valores.loteId || null,
  });
}

export async function contarArticulo(
  id: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(datos, "contado", "loteId");
  return registrar(id, "conteos", valores, "Conteo registrado.", {
    contado: numero(valores.contado),
    loteId: valores.loteId || null,
  });
}

async function registrar(
  id: string,
  que: string,
  valores: Record<string, string>,
  exito: string,
  body: object,
): Promise<Estado> {
  try {
    await api(`${ruta(id)}/${que}`, { method: "POST", body });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  revalidatePath("/inventario", "layout");
  return { exito };
}

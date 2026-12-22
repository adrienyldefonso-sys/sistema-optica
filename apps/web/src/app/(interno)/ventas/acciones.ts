"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import type { PaginaArticulos } from "@/lib/articulos";
import { estadoDeError, numero, textos, type Estado } from "@/lib/formularios";
import type { TipoVision } from "@/lib/lunas";
import {
  METODOS_PAGO,
  type MetodoPago,
  type Ojo,
  type OpcionesLunas,
  type Uso,
  type Venta,
} from "@/lib/ventas";

const ruta = (id: string) => `/ventas/${encodeURIComponent(id)}`;

/** Una venta toca stock, caja, órdenes y la ficha del paciente. */
const refrescar = () => revalidatePath("/", "layout");

export type DatosVenta = {
  pacienteId: string | null;
  recetaId: string | null;
  lunas: {
    calidadId: string;
    tipoVision: TipoVision;
    uso: Uso;
    ojos: Ojo[];
    precioUnitario: number | null;
  } | null;
  articulos: { articuloId: string; cantidad: number }[];
  servicios: { servicioId: string; cantidad: number }[];
  descuento: number;
  monturaPropia: string;
  observaciones: string;
};

/** Crea la cotización (sin `id`) o la cambia, y lleva a su página para cobrarla. */
export async function guardarVenta(id: string | null, datos: DatosVenta): Promise<Estado> {
  let venta: Venta;
  try {
    venta = await api<Venta>(id ? ruta(id) : "/ventas", {
      method: id ? "PUT" : "POST",
      body: datos,
    });
  } catch (error) {
    return estadoDeError(error);
  }
  refrescar();
  redirect(`/ventas/${venta.id}`);
}

export async function buscarArticulos(texto: string) {
  const { articulos } = await api<PaginaArticulos>(
    `/articulos?${new URLSearchParams({ buscar: texto.slice(0, 100) })}`,
  );
  return articulos;
}

export async function opcionesDeLunas(
  recetaId: string,
  tipoVision: TipoVision,
  uso: Uso,
): Promise<{ opciones: OpcionesLunas } | { error: string }> {
  try {
    const consulta = new URLSearchParams({ recetaId, tipoVision, uso });
    return { opciones: await api<OpcionesLunas>(`/ventas/opciones-lunas?${consulta}`) };
  } catch (error) {
    if (error instanceof ApiError) return { error: error.message };
    throw error;
  }
}

/** Lo escrito en CamposPago: un importe por método. */
function leerPagos(datos: FormData) {
  return (Object.keys(METODOS_PAGO) as MetodoPago[]).flatMap((metodo) => {
    const monto = numero(String(datos.get(`pago:${metodo}`) ?? ""));
    if (!monto) return [];
    const referencia = metodo === "EFECTIVO" ? "" : String(datos.get("referencia") ?? "");
    return { metodo, monto, referencia };
  });
}

function leerOrden(datos: FormData) {
  const { fechaPrometida, laboratorioId, notaOrden } = textos(
    datos,
    "fechaPrometida",
    "laboratorioId",
    "notaOrden",
  );
  return fechaPrometida
    ? { fechaPrometida, laboratorioId: laboratorioId || null, observaciones: notaOrden }
    : null;
}

const enviado = (datos: FormData) =>
  Object.fromEntries(
    [...datos].flatMap(([campo, valor]) => (typeof valor === "string" ? [[campo, valor]] : [])),
  );

async function operar(
  id: string,
  que: string,
  body: object,
  datos: FormData,
  exito?: string,
): Promise<Estado> {
  try {
    await api(`${ruta(id)}/${que}`, { method: "POST", body });
  } catch (error) {
    // Por si el error se debe a que algo cambió, como el stock o la caja.
    refrescar();
    return estadoDeError(error, enviado(datos));
  }
  refrescar();
  return { exito };
}

export async function confirmarVenta(
  id: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const body = {
    pagos: leerPagos(datos),
    orden: leerOrden(datos),
    laboratorio: datos.getAll("laboratorio"),
  };
  return operar(id, "confirmar", body, datos);
}

export async function registrarPagos(
  id: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const pagos = leerPagos(datos);
  if (pagos.length === 0) return { error: "Escribe cuánto paga el cliente." };
  return operar(id, "pagos", { pagos }, datos, "Pago registrado.");
}

export async function anularVenta(id: string, _: Estado, datos: FormData): Promise<Estado> {
  const { motivo, metodoReembolso } = textos(datos, "motivo", "metodoReembolso");
  return operar(id, "anular", { motivo, metodoReembolso: metodoReembolso || null }, datos);
}

export async function registrarDevolucion(
  id: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const { tipo, motivo, metodoReembolso } = textos(datos, "tipo", "motivo", "metodoReembolso");
  const lineas = datos.getAll("linea").map((lineaId) => ({
    lineaId,
    cantidad: numero(String(datos.get(`cantidad:${lineaId}`) ?? "1")),
    reingresa: tipo === "DEVOLUCION" && datos.get(`reingresa:${lineaId}`) === "on",
  }));
  const body = {
    tipo,
    motivo,
    lineas,
    metodoReembolso: metodoReembolso || null,
    orden: tipo === "GARANTIA" ? leerOrden(datos) : null,
    laboratorio: datos.get("aceptaLaboratorio") === "on" ? ["OD", "OI"] : [],
  };
  return operar(
    id,
    "devoluciones",
    body,
    datos,
    tipo === "GARANTIA" ? "Garantía registrada." : "Devolución registrada.",
  );
}

export async function guardarPrecioLuna(_: Estado, datos: FormData): Promise<Estado> {
  const valores = textos(
    datos,
    "calidadId",
    "tipoVision",
    "esferaHasta",
    "cilindroHasta",
    "precio",
  );
  return guardarPrecio("/precios/lunas", "POST", valores, {
    ...valores,
    esferaHasta: numero(valores.esferaHasta),
    cilindroHasta: numero(valores.cilindroHasta),
    precio: numero(valores.precio),
  });
}

export async function borrarPrecioLuna(id: string): Promise<Estado> {
  return guardarPrecio(`/precios/lunas/${encodeURIComponent(id)}`, "DELETE", {});
}

/** Alta (sin `id`) y edición. */
export async function guardarServicio(
  id: string | null,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(datos, "nombre", "precio", "activo");
  return guardarPrecio(
    id ? `/precios/servicios/${encodeURIComponent(id)}` : "/precios/servicios",
    id ? "PUT" : "POST",
    valores,
    {
      nombre: valores.nombre,
      precio: numero(valores.precio),
      activo: !id || valores.activo === "on",
    },
  );
}

export async function guardarLimite(
  rol: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(datos, "porcentaje");
  return guardarPrecio("/precios/limites", "PUT", valores, {
    rol,
    porcentaje: numero(valores.porcentaje),
  });
}

async function guardarPrecio(
  destino: string,
  method: "POST" | "PUT" | "DELETE",
  valores: Record<string, string>,
  body?: object,
): Promise<Estado> {
  try {
    await api(destino, { method, body });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  revalidatePath("/ventas", "layout");
  return { exito: "Guardado." };
}

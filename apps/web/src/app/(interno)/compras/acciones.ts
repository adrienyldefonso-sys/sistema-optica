"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import type { Compra } from "@/lib/compras";
import { estadoDeError, textos, type Estado } from "@/lib/formularios";
import type { TipoVision } from "@/lib/lunas";
import { leerRejilla, numero, valoresDe } from "@/lib/rejilla";

const refrescar = () => {
  revalidatePath("/compras", "layout");
  revalidatePath("/inventario", "layout");
};

const rutaDe = (id: string) => `/compras/${encodeURIComponent(id)}`;

const CAMPOS_PROVEEDOR = [
  "ruc",
  "razonSocial",
  "tipo",
  "contacto",
  "telefono",
  "email",
  "direccion",
];

export async function crearProveedor(_: Estado, datos: FormData): Promise<Estado> {
  const valores = textos(datos, ...CAMPOS_PROVEEDOR);
  try {
    await api("/proveedores", { method: "POST", body: valores });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  refrescar();
  return { exito: "Proveedor creado." };
}

export async function editarProveedor(
  id: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(datos, ...CAMPOS_PROVEEDOR, "estado");
  const { estado, ...campos } = valores;
  try {
    await api(`/proveedores/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: { ...campos, activo: estado === "activo" },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  refrescar();
  return { exito: "Cambios guardados.", valores };
}

const leerCompra = (datos: FormData) => {
  const valores = textos(datos, "proveedorId", "fechaEsperada", "observaciones");
  return { valores, body: { ...valores, fechaEsperada: valores.fechaEsperada || null } };
};

export async function crearCompra(_: Estado, datos: FormData): Promise<Estado> {
  const { valores, body } = leerCompra(datos);
  let compra: Compra;
  try {
    compra = await api("/compras", { method: "POST", body });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  refrescar();
  redirect(`${rutaDe(compra.id)}/lunas`);
}

export async function editarCompra(id: string, _: Estado, datos: FormData): Promise<Estado> {
  const { valores, body } = leerCompra(datos);
  try {
    await api(rutaDe(id), { method: "PUT", body });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  refrescar();
  return { exito: "Cambios guardados.", valores };
}

export async function ponerLunas(
  id: string,
  producto: { calidadId: string; tipoVision: TipoVision },
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const { costoUnitario } = textos(datos, "costoUnitario");
  const casillas = leerRejilla(datos);
  try {
    await api(`${rutaDe(id)}/lunas`, {
      method: "PUT",
      body: {
        ...producto,
        lineas: casillas
          .filter((c) => Number(c.texto) !== 0)
          .map(({ esfera, cilindro, texto }) => ({
            esfera,
            cilindro,
            cantidad: Number(texto),
            costoUnitario: numero(costoUnitario),
          })),
      },
    });
  } catch (error) {
    return estadoDeError(error, { costoUnitario, ...valoresDe(casillas) });
  }
  refrescar();
  redirect(rutaDe(id));
}

const todos = (datos: FormData) =>
  Object.fromEntries([...datos.entries()].map(([campo, valor]) => [campo, String(valor).trim()]));

/** Filas con una casilla `cantidad:id` y otra `costo:id`. */
const leerCantidades = (valores: Record<string, string>) =>
  Object.entries(valores).flatMap(([campo, cantidad]) => {
    const id = /^cantidad:(.+)$/.exec(campo)?.[1];
    return id
      ? { id, cantidad: Number(cantidad), costoUnitario: numero(valores[`costo:${id}`] ?? "") }
      : [];
  });

export async function ponerArticulos(id: string, _: Estado, datos: FormData): Promise<Estado> {
  const valores = todos(datos);
  try {
    await api(`${rutaDe(id)}/articulos`, {
      method: "PUT",
      body: {
        lineas: leerCantidades(valores)
          // Vacío deja el artículo como estaba; 0 lo quita de la orden.
          .filter((l) => valores[`cantidad:${l.id}`] !== "")
          .map(({ id: articuloId, ...linea }) => ({ articuloId, ...linea })),
      },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  refrescar();
  return { exito: "Guardado en la orden.", valores };
}

export async function pedirCompra(id: string): Promise<Estado> {
  try {
    await api(`${rutaDe(id)}/pedir`, { method: "POST" });
  } catch (error) {
    return estadoDeError(error);
  }
  refrescar();
  return {};
}

export async function recibirCompra(id: string, _: Estado, datos: FormData): Promise<Estado> {
  const valores = todos(datos);
  const lineas = leerCantidades(valores)
    .filter((l) => l.cantidad !== 0)
    .map(({ id: lineaId, ...linea }) => {
      const [codigo, vence] = [valores[`lote:${lineaId}`], valores[`vence:${lineaId}`]];
      return { lineaId, ...linea, lote: codigo && vence ? { codigo, vence } : null };
    });
  try {
    await api(`${rutaDe(id)}/recepciones`, {
      method: "POST",
      body: { documento: valores.documento, lineas },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  refrescar();
  return { exito: "Entrega registrada: el stock ya está actualizado." };
}

export async function cerrarCompra(id: string, _: Estado, datos: FormData): Promise<Estado> {
  const valores = textos(datos, "motivo");
  try {
    await api(`${rutaDe(id)}/cerrar`, { method: "POST", body: valores });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  refrescar();
  return {};
}

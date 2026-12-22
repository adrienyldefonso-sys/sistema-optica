"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { estadoDeError, textos, type Estado } from "@/lib/formularios";
import { claveMedida, type ConteoDetalle, type TipoVision } from "@/lib/lunas";

type Producto = { calidadId: string; tipoVision: TipoVision };

/** Un campo vacío no es un cero: se envía sin valor y la API lo rechaza si hace falta. */
const numero = (texto: string) => (texto.trim() === "" ? undefined : Number(texto));

const refrescar = () => revalidatePath("/inventario", "layout");

const contar = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Lo escrito en una RejillaCantidades, por casilla. */
function leerRejilla(datos: FormData) {
  return [...datos.entries()].flatMap(([nombre, valor]) => {
    const medida = /^m:(-?[\d.]+)\/(-?[\d.]+)$/.exec(nombre);
    if (!medida) return [];
    return {
      nombre,
      texto: String(valor).trim(),
      esfera: Number(medida[1]),
      cilindro: Number(medida[2]),
    };
  });
}

const valoresDe = (casillas: ReturnType<typeof leerRejilla>) =>
  Object.fromEntries(casillas.map((c) => [c.nombre, c.texto]));

export async function registrarIngreso(
  producto: Producto,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const campos = textos(datos, "proveedorId", "documento", "costoUnitario");
  const casillas = leerRejilla(datos);
  const valores = { ...campos, ...valoresDe(casillas) };
  const lineas = casillas
    .filter((c) => Number(c.texto) !== 0)
    .map(({ esfera, cilindro, texto }) => ({
      esfera,
      cilindro,
      cantidad: Number(texto),
      costoUnitario: numero(campos.costoUnitario),
    }));
  if (lineas.length === 0) {
    return { error: "Escribe la cantidad de al menos una medida.", valores };
  }
  const inicial = campos.proveedorId === "inicial";
  let registrado: { medidas: number; unidades: number };
  try {
    registrado = await api("/inventario/ingresos", {
      method: "POST",
      body: {
        ...producto,
        proveedorId: inicial ? null : campos.proveedorId,
        documento: campos.documento || null,
        lineas,
      },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  refrescar();
  const { unidades, medidas } = registrado;
  return {
    exito: `Ingreso registrado: ${contar(unidades, "unidad", "unidades")} en ${contar(medidas, "medida", "medidas")}.`,
  };
}

export async function registrarSalida(
  id: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(datos, "tipo", "cantidad", "motivo");
  try {
    await api(`/inventario/lunas/${encodeURIComponent(id)}/salidas`, {
      method: "POST",
      body: { ...valores, cantidad: numero(valores.cantidad) },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  refrescar();
  return { exito: "Salida registrada." };
}

export async function fijarMinimos(_: Estado, datos: FormData): Promise<Estado> {
  const rango = textos(
    datos,
    "esferaDesde",
    "esferaHasta",
    "cilindroDesde",
    "cilindroHasta",
    "stockMinimo",
  );
  const producto = textos(datos, "calidadId", "tipoVision");
  const valores = { ...producto, ...rango };
  let guardado: { medidas: number };
  try {
    guardado = await api("/inventario/minimos", {
      method: "POST",
      body: {
        ...producto,
        ...Object.fromEntries(
          Object.entries(rango).map(([campo, texto]) => [campo, numero(texto)]),
        ),
      },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  refrescar();
  return {
    exito: `Mínimo guardado en ${contar(guardado.medidas, "medida", "medidas")}.`,
    valores,
  };
}

export async function fijarMinimoDeLuna(
  { esfera, cilindro, ...producto }: Producto & { esfera: number; cilindro: number },
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  try {
    await api("/inventario/minimos", {
      method: "POST",
      body: {
        ...producto,
        esferaDesde: esfera,
        esferaHasta: esfera,
        cilindroDesde: cilindro,
        cilindroHasta: cilindro,
        stockMinimo: numero(textos(datos, "stockMinimo").stockMinimo),
      },
    });
  } catch (error) {
    return estadoDeError(error);
  }
  refrescar();
  return { exito: "Mínimo guardado." };
}

export async function abrirConteo(_: Estado, datos: FormData): Promise<Estado> {
  const valores = textos(datos, "calidadId", "tipoVision");
  let conteo: { id: string };
  try {
    conteo = await api("/inventario/conteos", { method: "POST", body: valores });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  redirect(`/inventario/conteos/${conteo.id}`);
}

export async function guardarConteo(
  id: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const casillas = leerRejilla(datos);
  const ruta = `/inventario/conteos/${encodeURIComponent(id)}`;
  try {
    const { lineas } = await api<ConteoDetalle>(ruta);
    const contadas = new Set(lineas.map(claveMedida));
    await api(`${ruta}/lineas`, {
      method: "PUT",
      body: {
        lineas: casillas
          // Una casilla vacía solo se envía si antes tenía algo: borra lo contado.
          .filter((c) => c.texto !== "" || contadas.has(claveMedida(c)))
          .map(({ esfera, cilindro, texto }) => ({
            esfera,
            cilindro,
            contado: texto === "" ? null : Number(texto),
          })),
      },
    });
  } catch (error) {
    return estadoDeError(error, valoresDe(casillas));
  }
  refrescar();
  return { exito: "Conteo guardado. Revisa abajo las diferencias." };
}

export async function aplicarConteo(id: string): Promise<Estado> {
  return cerrarConteo(id, "aplicar");
}

export async function anularConteo(id: string): Promise<Estado> {
  return cerrarConteo(id, "anular");
}

async function cerrarConteo(id: string, como: "aplicar" | "anular"): Promise<Estado> {
  try {
    await api(`/inventario/conteos/${encodeURIComponent(id)}/${como}`, { method: "POST" });
  } catch (error) {
    return estadoDeError(error);
  }
  refrescar();
  return {};
}

const CAMPOS_CALIDAD = [
  "nombre",
  "material",
  "indice",
  "tratamientos",
  "esferaMin",
  "esferaMax",
  "cilindroMin",
];

function cuerpoCalidad(valores: Record<string, string>) {
  return {
    nombre: valores.nombre,
    material: valores.material || null,
    indice: numero(valores.indice) ?? null,
    tratamientos: valores.tratamientos
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    esferaMin: numero(valores.esferaMin),
    esferaMax: numero(valores.esferaMax),
    cilindroMin: numero(valores.cilindroMin),
  };
}

export async function crearCalidad(_: Estado, datos: FormData): Promise<Estado> {
  const valores = textos(datos, ...CAMPOS_CALIDAD);
  try {
    await api("/inventario/calidades", { method: "POST", body: cuerpoCalidad(valores) });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  refrescar();
  return { exito: "Calidad creada." };
}

export async function editarCalidad(
  id: string,
  _: Estado,
  datos: FormData,
): Promise<Estado> {
  const valores = textos(datos, ...CAMPOS_CALIDAD, "estado");
  try {
    await api(`/inventario/calidades/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: { ...cuerpoCalidad(valores), activa: valores.estado === "activa" },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  refrescar();
  return { exito: "Cambios guardados." };
}

export async function crearProveedor(_: Estado, datos: FormData): Promise<Estado> {
  const valores = textos(datos, "ruc", "razonSocial", "tipo", "contacto");
  try {
    await api("/proveedores", {
      method: "POST",
      body: { ...valores, contacto: valores.contacto || null },
    });
  } catch (error) {
    return estadoDeError(error, valores);
  }
  refrescar();
  return { exito: "Proveedor creado." };
}

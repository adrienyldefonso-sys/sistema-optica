import { textoMedida, TIPOS_VISION, type Medida, type TipoVision } from "./lunas";

export const ESTADOS_COMPRA = {
  BORRADOR: { nombre: "Borrador", tono: "neutro" },
  PENDIENTE: { nombre: "Pedida", tono: "alerta" },
  PARCIAL: { nombre: "Llegó una parte", tono: "alerta" },
  RECIBIDA: { nombre: "Recibida", tono: "exito" },
  CERRADA: { nombre: "Cerrada incompleta", tono: "neutro" },
  ANULADA: { nombre: "Anulada", tono: "error" },
} as const;
export type EstadoCompra = keyof typeof ESTADOS_COMPRA;

export type Compra = {
  id: string;
  numero: number;
  estado: EstadoCompra;
  fechaEsperada: string | null;
  observaciones: string | null;
  creadaEn: string;
  pedidaEn: string | null;
  cerradaEn: string | null;
  motivoCierre: string | null;
  proveedor: { id: string; razonSocial: string; ruc: string };
  unidades: number;
  recibidas: number;
  total: string;
};

export const TIPOS_ARTICULO = {
  MONTURA: "Montura",
  ACCESORIO: "Accesorio",
  LENTE_CONTACTO: "Lente de contacto",
} as const;

export type ArticuloCompra = {
  id: string;
  tipo: keyof typeof TIPOS_ARTICULO;
  marca: string;
  modelo: string;
  color: string | null;
  talla: string | null;
  graduacion: string | null;
  codigoBarras: string;
  porLote: boolean;
};

export type LineaCompra = {
  id: string;
  cantidad: number;
  recibido: number;
  costoUnitario: string;
  lunaVariante:
    | (Medida & {
        id: string;
        calidadId: string;
        tipoVision: TipoVision;
        calidad: { nombre: string };
      })
    | null;
  articulo: ArticuloCompra | null;
};

export const nombreArticulo = (a: Omit<ArticuloCompra, "id" | "tipo" | "porLote">) =>
  [a.marca, a.modelo, a.color, a.talla, a.graduacion].filter(Boolean).join(" ");

/** Nombre y detalle de lo que se compra en una línea, sea luna o artículo. */
export function producto({ lunaVariante: luna, articulo }: LineaCompra) {
  if (articulo) {
    return {
      nombre: nombreArticulo(articulo),
      detalle: `${TIPOS_ARTICULO[articulo.tipo]} · ${articulo.codigoBarras}`,
    };
  }
  if (!luna) return { nombre: "", detalle: "" };
  return {
    nombre: textoMedida(luna),
    detalle: `${luna.calidad.nombre} · ${TIPOS_VISION[luna.tipoVision]}`,
  };
}

export type CompraDetalle = Compra & {
  creadaPor: { nombre: string };
  cerradaPor: { nombre: string } | null;
  lineas: LineaCompra[];
  recepciones: {
    id: string;
    documento: string;
    fecha: string;
    usuario: { nombre: string };
    unidades: number;
    total: string;
  }[];
};

export type Sugerencia = Medida & {
  stockActual: number;
  stockMinimo: number;
  enCamino: number;
  cantidad: number;
  costoPromedio: string;
};

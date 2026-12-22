import type { Medida, TipoVision } from "./lunas";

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

export type LineaCompra = {
  id: string;
  cantidad: number;
  recibido: number;
  costoUnitario: string;
  lunaVariante: Medida & {
    id: string;
    calidadId: string;
    tipoVision: TipoVision;
    calidad: { nombre: string };
  };
};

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

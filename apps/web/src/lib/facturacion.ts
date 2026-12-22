export const TIPOS_COMPROBANTE = {
  BOLETA: "Boleta",
  FACTURA: "Factura",
  NOTA_CREDITO_BOLETA: "Nota de crédito",
  NOTA_CREDITO_FACTURA: "Nota de crédito",
} as const;

export const ESTADOS_COMPROBANTE = {
  PENDIENTE: { nombre: "Por enviar", tono: "alerta" },
  ACEPTADO: { nombre: "Aceptado", tono: "exito" },
  RECHAZADO: { nombre: "Rechazado", tono: "error" },
} as const;

export const MOTIVOS_NOTA = {
  ANULACION: "Anulación de la operación",
  ERROR_EN_RUC: "Error en el RUC",
  DEVOLUCION_TOTAL: "Devolución total",
  DEVOLUCION_PARCIAL: "Devolución de productos",
} as const;

/** Catálogo 06 de SUNAT. */
export const DOCUMENTOS_SUNAT: Record<string, string> = {
  "0": "Sin documento",
  "1": "DNI",
  "4": "Carné de extranjería",
  "6": "RUC",
  "7": "Pasaporte",
};

export type Modo = "PRUEBA" | "PRODUCCION";

export type Comprobante = {
  id: string;
  ventaId: string;
  modo: Modo;
  tipo: keyof typeof TIPOS_COMPROBANTE;
  serie: string;
  numero: number;
  emitidoEn: string;
  clienteTipo: string;
  clienteNumero: string;
  clienteNombre: string;
  total: string;
  estado: keyof typeof ESTADOS_COMPROBANTE;
  anulado: boolean;
  mensaje: string | null;
};

export type LineaComprobante = {
  descripcion: string;
  cantidad: number;
  importe: string;
  valor: string;
  igv: string;
};

export type ComprobanteDetalle = Comprobante & {
  venta: { numero: number };
  usuario: { nombre: string };
  clienteDireccion: string | null;
  lineas: LineaComprobante[];
  gravada: string;
  igv: string;
  motivo: keyof typeof MOTIVOS_NOTA | null;
  modifica: Comprobante | null;
  notas: Comprobante[];
  porAcreditar: string;
  proximoIntento: string | null;
};

export type DatosFiscales = {
  ruc: string;
  razonSocial: string;
  nombreComercial: string | null;
  direccion: string;
  ubigeo: string;
};

export type Preparacion = {
  modo: Modo;
  faltanDatosFiscales: boolean;
  comprobanteId: string | null;
  venta: { id: string; numero: number; estado: string };
  cliente: { documento: string; numero: string; nombre: string } | null;
  exigeDocumento: boolean;
  lineas: LineaComprobante[];
  total: string;
  gravada: string;
  igv: string;
};

export const numeroComprobante = ({ serie, numero }: { serie: string; numero: number }) =>
  `${serie}-${String(numero).padStart(8, "0")}`;

export const numeroVenta = (numero: number) => `V-${String(numero).padStart(6, "0")}`;

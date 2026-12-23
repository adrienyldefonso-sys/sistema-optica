/** Tipos y formatos del inventario de lunas, para servidor y navegador. */
export const TIPOS_VISION = {
  MONOFOCAL: "Monofocal",
  BIFOCAL: "Bifocal",
  PROGRESIVO: "Progresivo",
  OCUPACIONAL: "Ocupacional",
} as const;
export type TipoVision = keyof typeof TIPOS_VISION;

export const TIPOS_MOVIMIENTO = {
  INGRESO: "Ingreso",
  VENTA: "Venta",
  MERMA: "Merma",
  ROTURA: "Rotura en montaje",
  GARANTIA: "Garantía",
  AJUSTE: "Ajuste de conteo",
  DEVOLUCION: "Devolución",
} as const;
export type TipoMovimiento = keyof typeof TIPOS_MOVIMIENTO;

export const ESTADOS_CONTEO = {
  ABIERTO: "Abierto",
  APLICADO: "Aplicado",
  ANULADO: "Anulado",
} as const;

/** La API envía los decimales como texto. */
export type Medida = { esfera: string | number; cilindro: string | number };

export type Calidad = {
  id: string;
  nombre: string;
  material: string | null;
  indice: string | null;
  tratamientos: string[];
  esferaMin: string;
  esferaMax: string;
  cilindroMin: string;
  activa: boolean;
};

export type LunaStock = Medida & {
  id: string;
  stockActual: number;
  stockMinimo: number;
};

/** Cuánto hay de una calidad y tipo, sumando todas sus medidas. */
export type ResumenLunas = {
  calidadId: string;
  calidad: string;
  tipoVision: TipoVision;
  unidades: number;
  agotadas: number;
  porReponer: number;
};

export type Movimiento = {
  id: string;
  fecha: string;
  tipo: TipoMovimiento;
  cantidad: number;
  saldo: number;
  costoUnitario?: string;
  motivo: string | null;
  documento: string | null;
  usuario: { nombre: string };
  proveedor: { razonSocial: string } | null;
  /** Solo en los movimientos de lunas. */
  lunaVariante?: Medida & {
    id: string;
    tipoVision: TipoVision;
    calidad: { nombre: string };
  };
  /** Solo en los artículos que se llevan por lote. */
  lote?: { codigo: string } | null;
};

export type PaginaMovimientos = {
  registros: Movimiento[];
  total: number;
  paginas: number;
};

export type Conteo = {
  id: string;
  calidad: Calidad;
  tipoVision: TipoVision;
  estado: keyof typeof ESTADOS_CONTEO;
  creadoPor: { nombre: string };
  creadoEn: string;
  cerradoPor: { nombre: string } | null;
  cerradoEn: string | null;
};
export type ConteoDetalle = Conteo & {
  lineas: (Medida & { id: string; stockSistema: number; contado: number })[];
  sinContar: (Medida & { stockActual: number })[];
};

export type Proveedor = {
  id: string;
  ruc: string;
  razonSocial: string;
  tipo: "LABORATORIO" | "DISTRIBUIDOR";
  contacto: string | null;
  telefono: string | null;
  email: string | null;
  direccion: string | null;
  activo: boolean;
};

/** Con signo y dos decimales, como se escriben en una receta: +1.50, 0.00, -2.25. */
export function dioptria(valor: string | number) {
  const n = Number(valor);
  return (n > 0 ? "+" : "") + n.toFixed(2);
}

export const textoMedida = ({ esfera, cilindro }: Medida) =>
  `Esf ${dioptria(esfera)} Cil ${dioptria(cilindro)}`;

export const claveMedida = (m: Medida) =>
  `${Number(m.esfera)}/${Number(m.cilindro)}`;

const formatoSoles = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });
export const soles = (monto: string | number) => formatoSoles.format(Number(monto));

/**
 * Filas y columnas de la grilla: el rango de la calidad, más las medidas fuera
 * de él que ya existan. Ambas van de mayor a menor.
 */
export function ejes(
  calidad: Pick<Calidad, "esferaMin" | "esferaMax" | "cilindroMin">,
  medidas: Medida[],
) {
  const eje = (desde: number, hasta: number, extra: number[]) => {
    const valores = new Set(extra);
    for (let v = desde; v <= hasta; v += 0.25) valores.add(v);
    return [...valores].sort((a, b) => b - a);
  };
  return {
    esferas: eje(
      Number(calidad.esferaMin),
      Number(calidad.esferaMax),
      medidas.map((m) => Number(m.esfera)),
    ),
    cilindros: eje(
      Number(calidad.cilindroMin),
      0,
      medidas.map((m) => Number(m.cilindro)),
    ),
  };
}

export function nivel({ stockActual, stockMinimo }: Pick<LunaStock, "stockActual" | "stockMinimo">) {
  if (stockActual === 0) return "agotada";
  return stockActual <= stockMinimo ? "baja" : "bien";
}

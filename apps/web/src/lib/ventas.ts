/** Formas y textos de ventas, caja y órdenes (apps/api: ventas, caja y ordenes). */
import type { ESTADOS_ORDEN, ESTADOS_VENTA, Persona, Receta } from "./clinica";
import type { TipoVision } from "./lunas";

export const METODOS_PAGO = {
  EFECTIVO: "Efectivo",
  TARJETA: "Tarjeta",
  TRANSFERENCIA: "Transferencia",
  YAPE: "Yape",
  PLIN: "Plin",
} as const;
export type MetodoPago = keyof typeof METODOS_PAGO;

export const USOS = { LEJOS: "De lejos", CERCA: "De cerca" } as const;
export type Uso = keyof typeof USOS;

export const TIPOS_DEVOLUCION = {
  DEVOLUCION: "Devolución",
  GARANTIA: "Garantía",
} as const;

export type EstadoVenta = keyof typeof ESTADOS_VENTA;
export type EstadoOrden = keyof typeof ESTADOS_ORDEN;
export type Ojo = "OD" | "OI";
export type Origen = "STOCK" | "LABORATORIO";

export type VentaEnLista = {
  id: string;
  numero: number;
  fecha: string;
  validaHasta: string;
  estado: EstadoVenta;
  total: string;
  saldo: string;
  paciente: Persona | null;
  vendedor: { nombre: string };
};
export type PaginaVentas = { ventas: VentaEnLista[]; total: number; paginas: number };

export type LineaVenta = {
  id: string;
  tipo: "LUNA" | "ARTICULO" | "SERVICIO";
  descripcion: string;
  cantidad: number;
  devueltas: number;
  precioUnitario: string;
  importe: string;
  articuloId: string | null;
  servicioId: string | null;
  calidadId: string | null;
  tipoVision: TipoVision | null;
  ojo: Ojo | null;
  esfera: string | null;
  articulo: { stock: number } | null;
};

export type Venta = VentaEnLista & {
  recetaId: string | null;
  subtotal: string;
  descuento: string;
  devuelto: string;
  pagado: string;
  monturaPropia: string | null;
  observaciones: string | null;
  motivoAnulada: string | null;
  lineas: LineaVenta[];
  /** Solo en cotizaciones: de dónde saldría hoy cada luna. */
  lunas: { ojo: Ojo; origen: Origen }[];
  pagos: {
    id: string;
    metodo: MetodoPago;
    monto: string;
    referencia: string | null;
    fecha: string;
    usuario: { nombre: string };
  }[];
  ordenes: {
    id: string;
    codigo: string;
    estado: EstadoOrden;
    garantia: boolean;
    fechaPrometida: string;
    fechaEntrega: string | null;
  }[];
  devoluciones: {
    id: string;
    tipo: keyof typeof TIPOS_DEVOLUCION;
    motivo: string;
    importe: string;
    fecha: string;
    usuario: { nombre: string };
    lineas: {
      id: string;
      cantidad: number;
      reingresa: boolean;
      linea: { descripcion: string };
    }[];
  }[];
};

export type OpcionesLunas = {
  paciente: Persona;
  tipoVision: TipoVision;
  uso: Uso;
  lunas: {
    ojo: Ojo;
    esfera: number;
    cilindro: number;
    eje: number | null;
    adicion: number | null;
  }[];
  calidades: {
    id: string;
    nombre: string;
    ojos: { ojo: Ojo; origen: Origen; precio: string | null }[];
  }[];
};

export type Servicio = { id: string; nombre: string; precio: string; activo: boolean };
export type Precios = {
  lunas: {
    id: string;
    calidadId: string;
    tipoVision: TipoVision;
    esferaHasta: string;
    cilindroHasta: string;
    precio: string;
    calidad: { nombre: string };
  }[];
  servicios: Servicio[];
  limites: { rol: "ADMINISTRADOR" | "OPTOMETRISTA" | "VENDEDOR"; porcentaje: string }[];
};

export type Caja = {
  id: string;
  abiertaEn: string;
  abiertaPor: { nombre: string };
  cerradaEn: string | null;
  cerradaPor: { nombre: string } | null;
  montoInicial: string;
  montoEsperado: string | null;
  montoArqueo: string | null;
  observaciones: string | null;
};
export type CajaDetalle = Caja & {
  totales: {
    metodos: { metodo: MetodoPago; monto: string }[];
    ingresos: string;
    egresos: string;
    efectivo: string;
  };
  movimientos: {
    id: string;
    tipo: "INGRESO" | "EGRESO";
    monto: string;
    concepto: string;
    fecha: string;
    usuario: { nombre: string };
  }[];
  pagos: {
    id: string;
    metodo: MetodoPago;
    monto: string;
    referencia: string | null;
    fecha: string;
    usuario: { nombre: string };
    venta: {
      id: string;
      numero: number;
      paciente: { nombres: string; apellidos: string } | null;
    };
  }[];
};

export type Laboratorio = { id: string; razonSocial: string };

export type OrdenEnLista = {
  id: string;
  codigo: string;
  estado: EstadoOrden;
  garantia: boolean;
  creadaEn: string;
  fechaPrometida: string;
  fechaEntrega: string | null;
  laboratorio: Laboratorio | null;
  venta: { id: string; numero: number; paciente: Persona };
  lunas: { origen: Origen }[];
};
export type PaginaOrdenes = {
  ordenes: OrdenEnLista[];
  total: number;
  paginas: number;
  resumen: { atrasadas: number; porEstado: Partial<Record<EstadoOrden, number>> };
};

export type Orden = Omit<OrdenEnLista, "lunas" | "venta"> & {
  observaciones: string | null;
  receta: Receta;
  siguientes: EstadoOrden[];
  venta: OrdenEnLista["venta"] & {
    /** Solo para quien trabaja con ventas. */
    saldo?: string;
    monturaPropia: string | null;
    lineas: { id: string; descripcion: string }[];
  };
  lunas: {
    id: string;
    origen: Origen;
    linea: {
      id: string;
      ojo: Ojo;
      esfera: string;
      cilindro: string;
      eje: number | null;
      adicion: string | null;
      tipoVision: TipoVision;
      calidad: { nombre: string };
    };
  }[];
  eventos: {
    id: string;
    estado: EstadoOrden;
    nota: string | null;
    fecha: string;
    usuario: { nombre: string };
  }[];
};

export const numeroVenta = (numero: number) => `V-${String(numero).padStart(6, "0")}`;

/** Suma importes sin los decimales sueltos de los números binarios. */
export const sumar = (montos: (number | string)[]) =>
  Math.round(montos.reduce<number>((suma, m) => suma + Math.round(Number(m) * 100), 0)) / 100;

export const TONOS_VENTA = {
  COTIZACION: "neutro",
  PENDIENTE_PAGO: "alerta",
  PAGADA: "exito",
  ANULADA: "error",
} as const;

import type { EstadoCita } from "./agenda";
import type { TipoVision } from "./lunas";

export const METODOS_PAGO = {
  EFECTIVO: "Efectivo",
  TARJETA: "Tarjeta",
  TRANSFERENCIA: "Transferencia",
  YAPE: "Yape",
  PLIN: "Plin",
} as const;

export const GRUPOS = {
  LUNA: "Lunas",
  MONTURA: "Monturas",
  ACCESORIO: "Accesorios",
  LENTE_CONTACTO: "Lentes de contacto",
  SERVICIO: "Servicios",
} as const;

export type VentasDia = { dia: string; ventas: number; neto: string };

export type ReporteVentas = {
  desde: string;
  hasta: string;
  resumen: {
    ventas: number;
    descuento: string;
    devuelto: string;
    neto: string;
    porCobrar: string;
    cobrado: string;
  };
  porDia: VentasDia[];
  porVendedor: { id: string; nombre: string; ventas: number; neto: string }[];
  porProducto: {
    grupo: keyof typeof GRUPOS;
    nombre: string | null;
    unidades: number;
    neto: string;
  }[];
  porMetodo: { metodo: keyof typeof METODOS_PAGO; monto: string }[];
};

export type ReporteMargen = {
  desde: string;
  hasta: string;
  calidades: {
    id: string;
    nombre: string;
    unidades: number;
    sinCosto: number;
    neto: string;
    netoConCosto: string;
    costo: string;
    margen: string;
    perdidas: number;
    costoPerdidas: string;
  }[];
};

export type SinRotacion = {
  dias: number;
  lunas: {
    id: string;
    calidad: string;
    tipoVision: TipoVision;
    esfera: string;
    cilindro: string;
    stock: number;
    valor: string;
    ultimaVenta: string | null;
  }[];
  articulos: {
    id: string;
    nombre: string;
    codigoBarras: string;
    stock: number;
    valor: string;
    ultimaVenta: string | null;
  }[];
};

export type Tablero = {
  hoy: string;
  ventas:
    | (Omit<VentasDia, "dia"> & {
        cobrado: string;
        porCobrar: string;
        deudores: number;
        porDia: VentasDia[];
      })
    | null;
  misVentas: Omit<VentasDia, "dia"> | null;
  caja: { abierta: { abiertaEn: string; abiertaPor: { nombre: string } } | null } | null;
  ordenes: {
    pendientes: number;
    atrasadas: number;
    listas: number;
    proximas: {
      id: string;
      codigo: string;
      estado: keyof typeof ESTADOS_ORDEN;
      fechaPrometida: string;
      receta: { paciente: { nombres: string; apellidos: string } };
    }[];
  } | null;
  stock: {
    lunas: number;
    articulos: number;
    primeras: {
      id: string;
      esfera: string;
      cilindro: string;
      stockActual: number;
      stockMinimo: number;
      calidad: { nombre: string };
    }[];
  } | null;
  compras: { porLlegar: number; atrasadas: number } | null;
  /** Las de hoy; al optometrista le llegan solo las suyas. */
  citas:
    | {
        id: string;
        inicio: string;
        nombre: string;
        motivo: string | null;
        estado: EstadoCita;
        pacienteId: string | null;
        optometrista: { nombre: string };
      }[]
    | null;
};

export const ESTADOS_ORDEN = {
  REGISTRADA: "Registrada",
  EN_LABORATORIO: "En laboratorio",
  EN_MONTAJE: "En montaje",
  CONTROL_CALIDAD: "Control de calidad",
  LISTA: "Lista",
  ENTREGADA: "Entregada",
  ANULADA: "Anulada",
} as const;

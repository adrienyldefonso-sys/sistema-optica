import { z } from 'zod';
import { TipoMovimiento, TipoVision } from '../generated/prisma/enums.js';
import {
  aCilindroNegativo,
  cilindroConsulta,
  cilindroSchema,
  claveMedida,
  esferaConsulta,
  esferaSchema,
} from './medidas.js';

export const POR_PAGINA = 50;
/** Tope por operación: caben la grilla más grande y una compra de cualquier tamaño real. */
export const MAX_LINEAS = 3500;

export const cantidad = z.number().int().min(1).max(10_000);
/** Costo por unidad en soles, con IGV. */
export const costoUnitario = z.number().min(0).max(100_000).multipleOf(0.01);
const producto = { calidadId: z.uuid(), tipoVision: z.enum(TipoVision) };

export const sinRepetir = (lineas: { esfera: number; cilindro: number }[]) =>
  new Set(lineas.map(claveMedida)).size === lineas.length;
export const REPETIDA =
  'Hay una medida repetida: junta sus cantidades en una línea';

// Calidades -------------------------------------------------------------------

const calidad = z.object({
  nombre: z.string().trim().min(2).max(80),
  material: z.string().trim().max(80).nullish(),
  indice: z.number().min(1.4).max(2).multipleOf(0.01).nullish(),
  tratamientos: z.array(z.string().trim().min(1).max(60)).max(10),
  esferaMin: esferaSchema.min(-15).max(0),
  esferaMax: esferaSchema.min(0).max(15),
  cilindroMin: cilindroSchema.min(-6).max(0),
});
export const crearCalidadSchema = calidad.partial().required({ nombre: true });
export type CrearCalidadDto = z.infer<typeof crearCalidadSchema>;

export const editarCalidadSchema = calidad
  .extend({ activa: z.boolean() })
  .partial();
export type EditarCalidadDto = z.infer<typeof editarCalidadSchema>;

// Consultas -------------------------------------------------------------------

export const matrizSchema = z.object(producto);
export type MatrizDto = z.infer<typeof matrizSchema>;

export const disponibilidadSchema = z.object({
  tipoVision: z.enum(TipoVision).default('MONOFOCAL'),
  odEsfera: esferaConsulta,
  odCilindro: cilindroConsulta.default(0),
  oiEsfera: esferaConsulta,
  oiCilindro: cilindroConsulta.default(0),
});
export type DisponibilidadDto = z.infer<typeof disponibilidadSchema>;

export const filtrosMovimientosSchema = z.object({
  lunaVarianteId: z.uuid().optional(),
  calidadId: z.uuid().optional(),
  tipo: z.enum(TipoMovimiento).optional(),
  /** Instantes ISO 8601; `hasta` no se incluye. */
  desde: z.iso.datetime({ offset: true }).optional(),
  hasta: z.iso.datetime({ offset: true }).optional(),
  pagina: z.coerce.number().int().min(1).max(100_000).default(1),
});
export type FiltrosMovimientosDto = z.infer<typeof filtrosMovimientosSchema>;

// Movimientos -----------------------------------------------------------------

export const ingresoSchema = z
  .object({
    ...producto,
    /** Sin proveedor es fabricación propia o la carga del inventario inicial. */
    proveedorId: z.uuid().nullish(),
    fabricacionPropia: z.boolean().default(false),
    documento: z.string().trim().max(60).nullish(),
    lineas: z
      .array(
        z
          .object({
            esfera: esferaSchema,
            cilindro: cilindroSchema,
            cantidad,
            /** Sin costo, entra al costo promedio vigente. */
            costoUnitario: costoUnitario.optional(),
          })
          .transform(aCilindroNegativo),
      )
      .min(1)
      .max(MAX_LINEAS)
      .refine(sinRepetir, REPETIDA),
  })
  .refine((d) => !d.proveedorId || d.documento, {
    path: ['documento'],
    message: 'Una compra lleva el número de factura, boleta o guía',
  })
  .refine(
    (d) =>
      !d.proveedorId || d.lineas.every((l) => l.costoUnitario !== undefined),
    {
      path: ['costoUnitario'],
      message: 'Una compra lleva su costo por unidad',
    },
  )
  .refine((d) => !(d.proveedorId && d.fabricacionPropia), {
    path: ['proveedorId'],
    message: 'Lo de fabricación propia no lleva proveedor',
  });
export type IngresoDto = z.infer<typeof ingresoSchema>;

export const salidaSchema = z.object({
  tipo: z.enum(['MERMA', 'ROTURA', 'GARANTIA']),
  cantidad,
  motivo: z.string().trim().min(3).max(200),
});
export type SalidaDto = z.infer<typeof salidaSchema>;

export const minimosSchema = z
  .object({
    ...producto,
    esferaDesde: esferaSchema,
    esferaHasta: esferaSchema,
    cilindroDesde: cilindroSchema.max(0),
    cilindroHasta: cilindroSchema.max(0),
    stockMinimo: z.number().int().min(0).max(10_000),
  })
  .transform((d) => ({
    ...d,
    esferaDesde: Math.min(d.esferaDesde, d.esferaHasta),
    esferaHasta: Math.max(d.esferaDesde, d.esferaHasta),
    cilindroDesde: Math.min(d.cilindroDesde, d.cilindroHasta),
    cilindroHasta: Math.max(d.cilindroDesde, d.cilindroHasta),
  }))
  .refine(
    (d) =>
      ((d.esferaHasta - d.esferaDesde) * 4 + 1) *
        ((d.cilindroHasta - d.cilindroDesde) * 4 + 1) <=
      MAX_LINEAS,
    'El rango es demasiado grande',
  );
export type MinimosDto = z.infer<typeof minimosSchema>;

// Inventario físico -----------------------------------------------------------

export const lineasConteoSchema = z.object({
  lineas: z
    .array(
      z
        .object({
          esfera: esferaSchema,
          cilindro: cilindroSchema,
          /** null borra lo contado en esa medida. */
          contado: z.number().int().min(0).max(100_000).nullable(),
        })
        .transform(aCilindroNegativo),
    )
    .max(MAX_LINEAS)
    .refine(sinRepetir, REPETIDA),
});
export type LineasConteoDto = z.infer<typeof lineasConteoSchema>;

// Avisos ----------------------------------------------------------------------

export const paginaAvisosSchema = z.object({
  pagina: z.coerce.number().int().min(1).max(100_000).default(1),
});
export type PaginaAvisosDto = z.infer<typeof paginaAvisosSchema>;

export const avisosVistosSchema = z.object({
  /** La fecha del aviso más reciente que se vio. */
  hasta: z.iso.datetime({ offset: true }),
});
export type AvisosVistosDto = z.infer<typeof avisosVistosSchema>;

import { z } from 'zod';
import { aFecha } from '../comun/fechas.js';
import { paginaSchema } from '../comun/paginas.js';
import { textoOpcional } from '../comun/texto.js';
import { TipoArticulo } from '../generated/prisma/enums.js';

const importe = z.number().min(0).max(100_000).multipleOf(0.01);
const cantidad = z.number().int().min(1).max(10_000);

const articulo = z.object({
  marca: z.string().trim().min(1).max(60),
  modelo: z.string().trim().min(1).max(80),
  color: textoOpcional(40),
  material: textoOpcional(40),
  talla: textoOpcional(30),
  graduacion: textoOpcional(60),
  /** Vacío: el sistema asigna uno. Solo lo que un lector de Code 128 puede leer. */
  codigoBarras: z
    .string()
    .trim()
    .max(30)
    .regex(/^[\x21-\x7e]*$/, 'El código lleva solo letras, números y signos.')
    .nullish(),
  precio: importe,
  stockMinimo: z.number().int().min(0).max(10_000).default(0),
});

export const crearArticuloSchema = articulo.extend({
  tipo: z.enum(TipoArticulo),
  porLote: z.boolean().default(false),
});
export type CrearArticuloDto = z.output<typeof crearArticuloSchema>;

export const editarArticuloSchema = articulo.extend({ activo: z.boolean() });
export type EditarArticuloDto = z.output<typeof editarArticuloSchema>;

export const filtrosArticulosSchema = z.object({
  buscar: z.string().max(100).default(''),
  tipo: z.enum(TipoArticulo).optional(),
  /** Por defecto solo los que están a la venta. */
  inactivos: z.stringbool().default(false),
  pagina: paginaSchema,
});
export type FiltrosArticulosDto = z.output<typeof filtrosArticulosSchema>;

export const ingresoArticuloSchema = z
  .object({
    cantidad,
    costoUnitario: importe,
    /** Sin proveedor es la carga del inventario inicial. */
    proveedorId: z.uuid().nullish(),
    documento: textoOpcional(60),
    lote: z
      .object({
        codigo: z.string().trim().min(1).max(40),
        vence: z.iso.date().transform(aFecha),
      })
      .nullish(),
  })
  .refine((d) => !d.proveedorId || d.documento, {
    path: ['documento'],
    message: 'Una compra lleva el número de factura, boleta o guía',
  });
export type IngresoArticuloDto = z.output<typeof ingresoArticuloSchema>;

const motivo = z.string().trim().min(3).max(200);

export const salidaArticuloSchema = z.object({
  tipo: z.enum(['MERMA', 'ROTURA', 'GARANTIA']),
  cantidad,
  motivo,
  loteId: z.uuid().nullish(),
});
export type SalidaArticuloDto = z.output<typeof salidaArticuloSchema>;

export const conteoArticuloSchema = z.object({
  contado: z.number().int().min(0).max(100_000),
  loteId: z.uuid().nullish(),
});
export type ConteoArticuloDto = z.output<typeof conteoArticuloSchema>;

export const etiquetasSchema = z.object({
  cantidad: z.coerce.number().int().min(1).max(200).default(1),
  /** `rollo`: una etiqueta de 50 × 25 mm por página. `a4`: hoja de 44. */
  formato: z.enum(['rollo', 'a4']).default('rollo'),
});
export type EtiquetasDto = z.output<typeof etiquetasSchema>;

import { z } from 'zod';
import { paginaSchema } from '../comun/paginas.js';
import { textoOpcional } from '../comun/texto.js';
import { EstadoOrdenCompra, TipoVision } from '../generated/prisma/enums.js';
import {
  cantidad,
  costoUnitario,
  MAX_LINEAS,
  REPETIDA,
  sinRepetir,
} from '../inventario/inventario.dto.js';
import {
  aCilindroNegativo,
  cilindroSchema,
  esferaSchema,
} from '../inventario/medidas.js';

export const POR_PAGINA = 30;

export const filtrosComprasSchema = z.object({
  estado: z.enum(EstadoOrdenCompra).optional(),
  proveedorId: z.uuid().optional(),
  pagina: paginaSchema,
});
export type FiltrosComprasDto = z.infer<typeof filtrosComprasSchema>;

export const datosCompraSchema = z.object({
  proveedorId: z.uuid(),
  fechaEsperada: z.iso.date().nullish(),
  observaciones: textoOpcional(500),
});
export type DatosCompraDto = z.infer<typeof datosCompraSchema>;

/** Reemplaza lo pedido de una calidad y tipo; sin líneas, lo quita de la orden. */
export const lunasCompraSchema = z.object({
  calidadId: z.uuid(),
  tipoVision: z.enum(TipoVision),
  lineas: z
    .array(
      z
        .object({
          esfera: esferaSchema,
          cilindro: cilindroSchema,
          cantidad,
          costoUnitario,
        })
        .transform(aCilindroNegativo),
    )
    .max(MAX_LINEAS)
    .refine(sinRepetir, REPETIDA),
});
export type LunasCompraDto = z.infer<typeof lunasCompraSchema>;

/** Pone o cambia artículos en la orden; con cantidad 0 los quita. */
export const articulosCompraSchema = z.object({
  lineas: z
    .array(
      z.object({
        articuloId: z.uuid(),
        cantidad: z.number().int().min(0).max(10_000),
        costoUnitario,
      }),
    )
    .min(1, 'Escribe la cantidad de al menos un artículo.')
    .max(200),
});
export type ArticulosCompraDto = z.infer<typeof articulosCompraSchema>;

export const buscarArticulosSchema = z.object({
  buscar: z.string().trim().max(100).default(''),
});
export type BuscarArticulosDto = z.infer<typeof buscarArticulosSchema>;

export const recepcionSchema = z.object({
  documento: z
    .string()
    .trim()
    .min(1, 'Escribe el número de factura, boleta o guía.')
    .max(60),
  lineas: z
    .array(
      z.object({
        lineaId: z.uuid(),
        cantidad,
        costoUnitario,
        /** Obligatorio en los artículos que se llevan por lote. */
        lote: z
          .object({
            codigo: z.string().trim().min(1).max(60),
            vence: z.iso.date(),
          })
          .nullish(),
      }),
    )
    .min(1, 'Escribe la cantidad que llegó de al menos un producto.')
    .max(MAX_LINEAS)
    .refine(
      (lineas) => new Set(lineas.map((l) => l.lineaId)).size === lineas.length,
      'Hay un producto repetido en la recepción.',
    ),
});
export type RecepcionDto = z.infer<typeof recepcionSchema>;

export const cierreSchema = z.object({
  motivo: z.string().trim().min(3, 'Escribe el motivo.').max(200),
});
export type CierreDto = z.infer<typeof cierreSchema>;

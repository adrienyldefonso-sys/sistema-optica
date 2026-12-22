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

export const recepcionSchema = z.object({
  documento: z
    .string()
    .trim()
    .min(1, 'Escribe el número de factura, boleta o guía')
    .max(60),
  lineas: z
    .array(z.object({ lineaId: z.uuid(), cantidad, costoUnitario }))
    .min(1, 'Escribe la cantidad que llegó de al menos un producto')
    .max(MAX_LINEAS)
    .refine(
      (lineas) => new Set(lineas.map((l) => l.lineaId)).size === lineas.length,
      'Hay un producto repetido en la recepción',
    ),
});
export type RecepcionDto = z.infer<typeof recepcionSchema>;

export const cierreSchema = z.object({
  motivo: z.string().trim().min(3, 'Escribe el motivo').max(200),
});
export type CierreDto = z.infer<typeof cierreSchema>;

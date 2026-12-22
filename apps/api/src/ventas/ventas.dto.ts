import { z } from 'zod';
import { hoyEnLima } from '../comun/fechas.js';
import { paginaSchema } from '../comun/paginas.js';
import { textoOpcional } from '../comun/texto.js';
import {
  EstadoVenta,
  MetodoPago,
  Ojo,
  TipoDevolucion,
  TipoVision,
} from '../generated/prisma/enums.js';

const importe = z.number().min(0).max(100_000).multipleOf(0.01);
const motivo = z.string().trim().min(3).max(200);
const uso = z.enum(['LEJOS', 'CERCA']).default('LEJOS');

export const ventaSchema = z
  .object({
    /** Se puede omitir si hay receta, o en una venta de mostrador. */
    pacienteId: z.uuid().nullish(),
    recetaId: z.uuid().nullish(),
    /** Las lunas de la receta, con la misma calidad en los ojos elegidos. */
    lunas: z
      .object({
        calidadId: z.uuid(),
        tipoVision: z.enum(TipoVision),
        uso,
        ojos: z
          .array(z.enum(Ojo))
          .min(1)
          .transform((ojos) => [...new Set(ojos)].sort()),
        /** Solo cuenta si la medida no está en la lista de precios. */
        precioUnitario: importe.min(0.01).nullish(),
      })
      .nullish(),
    articulos: z
      .array(
        z.object({
          articuloId: z.uuid(),
          cantidad: z.number().int().min(1).max(100),
        }),
      )
      .max(50)
      .default([]),
    servicios: z
      .array(
        z.object({
          servicioId: z.uuid(),
          cantidad: z.number().int().min(1).max(100),
        }),
      )
      .max(20)
      .default([]),
    descuento: importe.default(0),
    monturaPropia: textoOpcional(120),
    observaciones: textoOpcional(500),
  })
  .refine((v) => !v.lunas || v.recetaId, {
    path: ['recetaId'],
    message: 'Las lunas se cotizan desde una receta.',
  })
  .refine((v) => v.lunas || v.articulos.length + v.servicios.length > 0, {
    path: ['articulos'],
    message: 'Agrega al menos una luna, un artículo o un servicio.',
  });
export type VentaDto = z.output<typeof ventaSchema>;

export const opcionesLunasSchema = z.object({
  recetaId: z.uuid(),
  tipoVision: z.enum(TipoVision).optional(),
  uso,
});
export type OpcionesLunasDto = z.output<typeof opcionesLunasSchema>;

export const filtrosVentasSchema = z.object({
  /** Paciente, o número de venta como V-000012. */
  buscar: z.string().max(100).default(''),
  estado: z.enum(EstadoVenta).optional(),
  desde: z.iso.datetime({ offset: true }).optional(),
  hasta: z.iso.datetime({ offset: true }).optional(),
  pagina: paginaSchema,
});
export type FiltrosVentasDto = z.output<typeof filtrosVentasSchema>;

const pagos = z
  .array(
    z.object({
      metodo: z.enum(MetodoPago),
      monto: importe.min(0.01),
      referencia: textoOpcional(60),
    }),
  )
  .max(10);
export type PagoDto = z.output<typeof pagos>[number];

export const pagosSchema = z.object({ pagos: pagos.min(1) });
export type PagosDto = z.output<typeof pagosSchema>;

const orden = z.object({
  fechaPrometida: z.iso
    .date()
    .refine((dia) => dia >= hoyEnLima(), 'La fecha prometida ya pasó.'),
  laboratorioId: z.uuid().nullish(),
  observaciones: textoOpcional(500),
});
export type NuevaOrdenDto = z.output<typeof orden>;

/** Ojos cuya luna se acepta pedir al laboratorio si no hay stock. */
const laboratorio = z.array(z.enum(Ojo)).default([]);

export const confirmarSchema = z.object({
  pagos: pagos.default([]),
  /** Obligatoria si la venta lleva lunas. */
  orden: orden.nullish(),
  laboratorio,
});
export type ConfirmarDto = z.output<typeof confirmarSchema>;

export const anularSchema = z.object({
  motivo,
  /** Cómo se devuelve lo pagado; obligatorio si hay pagos. */
  metodoReembolso: z.enum(MetodoPago).nullish(),
});
export type AnularDto = z.output<typeof anularSchema>;

export const devolucionSchema = z.object({
  tipo: z.enum(TipoDevolucion),
  motivo,
  lineas: z
    .array(
      z.object({
        lineaId: z.uuid(),
        cantidad: z.number().int().min(1).max(100),
        /** Está en buen estado y vuelve al stock. */
        reingresa: z.boolean().default(false),
      }),
    )
    .min(1, 'Elige qué se devuelve o se repone.')
    .refine(
      (lineas) => new Set(lineas.map((l) => l.lineaId)).size === lineas.length,
      'Hay una línea repetida.',
    ),
  metodoReembolso: z.enum(MetodoPago).nullish(),
  /** La orden que repone lunas por garantía. */
  orden: orden.nullish(),
  laboratorio,
});
export type DevolucionDto = z.output<typeof devolucionSchema>;

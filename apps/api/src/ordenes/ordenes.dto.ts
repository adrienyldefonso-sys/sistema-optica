import { z } from 'zod';
import { aFecha } from '../comun/fechas.js';
import { paginaSchema } from '../comun/paginas.js';
import { textoOpcional } from '../comun/texto.js';
import { EstadoOrden } from '../generated/prisma/enums.js';

export const filtrosOrdenesSchema = z.object({
  /** Paciente o código de la orden. */
  buscar: z.string().max(100).default(''),
  /** Sin estado: las que faltan entregar, o todas si se busca algo. */
  estado: z.enum(EstadoOrden).optional(),
  atrasadas: z.stringbool().default(false),
  pagina: paginaSchema,
});
export type FiltrosOrdenesDto = z.output<typeof filtrosOrdenesSchema>;

export const editarOrdenSchema = z.object({
  fechaPrometida: z.iso.date().transform(aFecha),
  laboratorioId: z.uuid().nullish(),
  observaciones: textoOpcional(500),
});
export type EditarOrdenDto = z.output<typeof editarOrdenSchema>;

export const cambiarEstadoSchema = z.object({
  estado: z.enum(EstadoOrden),
  nota: textoOpcional(200),
});
export type CambiarEstadoDto = z.output<typeof cambiarEstadoSchema>;

export const costosSchema = z.object({
  costos: z
    .array(
      z.object({
        lineaId: z.uuid(),
        costoUnitario: z.number().min(0).max(100_000).multipleOf(0.01),
      }),
    )
    .min(1)
    .max(10),
});
export type CostosDto = z.output<typeof costosSchema>;

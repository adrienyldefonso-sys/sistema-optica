import { z } from 'zod';
import { textoOpcional } from '../comun/texto.js';
import { TipoMovimientoCaja } from '../generated/prisma/enums.js';

const importe = z.number().min(0).max(1_000_000).multipleOf(0.01);

export const abrirCajaSchema = z.object({ montoInicial: importe });
export type AbrirCajaDto = z.output<typeof abrirCajaSchema>;

export const movimientoCajaSchema = z.object({
  tipo: z.enum(TipoMovimientoCaja),
  monto: importe.min(0.01),
  concepto: z.string().trim().min(3).max(200),
});
export type MovimientoCajaDto = z.output<typeof movimientoCajaSchema>;

export const cerrarCajaSchema = z.object({
  /** El efectivo contado. */
  montoArqueo: importe,
  observaciones: textoOpcional(500),
});
export type CerrarCajaDto = z.output<typeof cerrarCajaSchema>;

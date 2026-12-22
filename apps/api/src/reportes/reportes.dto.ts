import { z } from 'zod';
import { hoyEnLima, sumarDias } from '../comun/fechas.js';

/** Días de Lima, ambos incluidos; por defecto, el mes en curso. */
export const periodoSchema = z
  .object({
    desde: z.iso.date().optional(),
    hasta: z.iso.date().optional(),
  })
  .transform(({ desde, hasta = hoyEnLima() }) => ({
    desde: desde ?? `${hasta.slice(0, 8)}01`,
    hasta,
  }))
  .refine((p) => p.desde <= p.hasta, 'La fecha inicial es posterior a la final.')
  .refine(
    (p) => p.hasta <= sumarDias(p.desde, 366),
    'El periodo puede ser de un año como máximo.',
  );
export type PeriodoDto = z.infer<typeof periodoSchema>;

export const sinRotacionSchema = z.object({
  dias: z.coerce.number().int().min(1).max(3650).default(90),
});
export type SinRotacionDto = z.infer<typeof sinRotacionSchema>;

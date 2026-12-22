import { z } from 'zod';
import { AccionAuditoria } from '../generated/prisma/enums.js';

export const POR_PAGINA = 50;

export const filtrosAuditoriaSchema = z.object({
  entidad: z.string().max(60).optional(),
  entidadId: z.string().max(60).optional(),
  usuarioId: z.uuid().optional(),
  accion: z.enum(AccionAuditoria).optional(),
  /** Instantes ISO 8601; `hasta` no se incluye. */
  desde: z.iso.datetime({ offset: true }).optional(),
  hasta: z.iso.datetime({ offset: true }).optional(),
  pagina: z.coerce.number().int().min(1).max(100_000).default(1),
});
export type FiltrosAuditoriaDto = z.infer<typeof filtrosAuditoriaSchema>;

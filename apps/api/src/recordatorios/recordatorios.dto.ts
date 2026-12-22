import { z } from 'zod';
import { paginaSchema } from '../comun/paginas.js';
import {
  EstadoRecordatorio,
  TipoRecordatorio,
} from '../generated/prisma/enums.js';

export const filtrosSchema = z.object({
  tipo: z.enum(TipoRecordatorio).optional(),
  estado: z.enum(EstadoRecordatorio).optional(),
  pagina: paginaSchema,
});
export type FiltrosDto = z.output<typeof filtrosSchema>;

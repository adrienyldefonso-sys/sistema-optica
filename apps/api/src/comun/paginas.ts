import { z } from 'zod';

export const paginaSchema = z.coerce
  .number()
  .int()
  .min(1)
  .max(100_000)
  .default(1);

export const paginas = (total: number, porPagina: number) =>
  Math.max(1, Math.ceil(total / porPagina));

export const paginaQuery = z.object({ pagina: paginaSchema });
export type PaginaQuery = z.output<typeof paginaQuery>;

import { z } from 'zod';

export const crearSedeSchema = z.object({
  nombre: z.string().trim().min(2).max(120),
  direccion: z.string().trim().max(200).nullish(),
});
export type CrearSedeDto = z.infer<typeof crearSedeSchema>;

export const editarSedeSchema = crearSedeSchema
  .extend({ activa: z.boolean() })
  .partial();
export type EditarSedeDto = z.infer<typeof editarSedeSchema>;

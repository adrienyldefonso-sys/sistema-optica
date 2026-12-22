import { z } from 'zod';
import { TipoProveedor } from '../generated/prisma/enums.js';
import { rucValido } from './ruc.js';

export const crearProveedorSchema = z.object({
  ruc: z
    .string()
    .trim()
    .refine(rucValido, 'El RUC no es válido: revisa sus 11 dígitos'),
  razonSocial: z.string().trim().min(2).max(160),
  tipo: z.enum(TipoProveedor),
  contacto: z.string().trim().max(160).nullish(),
});
export type CrearProveedorDto = z.infer<typeof crearProveedorSchema>;

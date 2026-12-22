import { z } from 'zod';
import { textoOpcional } from '../comun/texto.js';
import { TipoProveedor } from '../generated/prisma/enums.js';
import { rucValido } from './ruc.js';

export const crearProveedorSchema = z.object({
  ruc: z
    .string()
    .trim()
    .refine(rucValido, 'El RUC no es válido: revisa sus 11 dígitos.'),
  razonSocial: z.string().trim().min(2).max(160),
  tipo: z.enum(TipoProveedor),
  contacto: textoOpcional(160),
  telefono: textoOpcional(40),
  email: z
    .union([z.literal(''), z.email('El correo no es válido.')])
    .nullish()
    .transform((v) => v || null),
  direccion: textoOpcional(200),
});
export type CrearProveedorDto = z.infer<typeof crearProveedorSchema>;

export const editarProveedorSchema = crearProveedorSchema.extend({
  activo: z.boolean(),
});
export type EditarProveedorDto = z.infer<typeof editarProveedorSchema>;

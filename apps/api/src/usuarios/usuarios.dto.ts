import { z } from 'zod';
import { correo } from '../auth/auth.dto.js';
import { nuevaPassword } from '../auth/passwords.js';
import { Rol } from '../generated/prisma/enums.js';

const datos = z.object({
  nombre: z.string().trim().min(2).max(120),
  email: correo,
  rol: z.enum(Rol),
  sedeId: z.uuid(),
});

export const crearUsuarioSchema = datos.extend({ password: nuevaPassword });
export type CrearUsuarioDto = z.infer<typeof crearUsuarioSchema>;

export const editarUsuarioSchema = datos
  .extend({ activo: z.boolean() })
  .partial();
export type EditarUsuarioDto = z.infer<typeof editarUsuarioSchema>;

export const restablecerPasswordSchema = z.object({ password: nuevaPassword });
export type RestablecerPasswordDto = z.infer<typeof restablecerPasswordSchema>;

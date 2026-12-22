import { z } from 'zod';
import { nuevaPassword } from './passwords.js';

export const correo = z.string().trim().toLowerCase().pipe(z.email());

export const loginSchema = z.object({
  email: correo,
  password: z.string().min(1).max(128),
});
export type LoginDto = z.infer<typeof loginSchema>;

export const refreshSchema = z.object({ refreshToken: z.string().min(1) });
export type RefreshDto = z.infer<typeof refreshSchema>;

export const cambiarPasswordSchema = z
  .object({
    actual: z.string().min(1).max(128),
    nueva: nuevaPassword,
  })
  .refine((v) => v.actual !== v.nueva, {
    path: ['nueva'],
    message: 'La contraseña nueva debe ser distinta de la actual',
  });
export type CambiarPasswordDto = z.infer<typeof cambiarPasswordSchema>;

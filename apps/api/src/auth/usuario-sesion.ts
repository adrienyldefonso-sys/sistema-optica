import type { Prisma } from '../generated/prisma/client.js';

/** Lo que cada petición sabe del usuario: `@CurrentUser() usuario: UsuarioSesion`. */
export const CAMPOS_SESION = {
  id: true,
  nombre: true,
  email: true,
  rol: true,
  sedeId: true,
  sede: { select: { nombre: true } },
  debeCambiarPassword: true,
} satisfies Prisma.UsuarioSelect;

export type UsuarioSesion = Prisma.UsuarioGetPayload<{
  select: typeof CAMPOS_SESION;
}>;

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: UsuarioSesion;
  }
}

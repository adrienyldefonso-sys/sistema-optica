import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { PrismaService } from '../prisma/prisma.service.js';
import { CAMPOS_SESION, type UsuarioSesion } from './usuario-sesion.js';

/** Carga al usuario en cada petición: desactivarlo o cambiarle el rol surte efecto de inmediato. */
@Injectable()
export class JwtAuth extends JwtBearerProvider<UsuarioSesion> {
  constructor(
    private readonly prisma: PrismaService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  protected validate({ sub }: JwtClaims) {
    if (!sub) return null;
    return this.prisma.usuario.findUnique({
      where: { id: sub, activo: true },
      select: CAMPOS_SESION,
    });
  }
}

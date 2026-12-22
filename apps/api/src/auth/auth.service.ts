import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  RefreshTokenError,
  type TokenPair,
  TokenService,
} from '@nestjs/authentication';
import type { Usuario } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CambiarPasswordDto, LoginDto } from './auth.dto.js';
import { cifrarPassword, verificarPassword } from './passwords.js';
import type { UsuarioSesion } from './usuario-sesion.js';

export const MAX_INTENTOS = 5;
export const MINUTOS_BLOQUEO = 15;

const CREDENCIALES_INVALIDAS = 'Correo o contraseña incorrectos';
const CUENTA_BLOQUEADA = `Cuenta bloqueada por ${MAX_INTENTOS} intentos fallidos. Espera ${MINUTOS_BLOQUEO} minutos o pide a un administrador que la desbloquee.`;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
  ) {}

  async login({ email, password }: LoginDto): Promise<TokenPair> {
    const usuario = await this.prisma.usuario.findUnique({ where: { email } });
    if (!usuario?.activo) {
      await verificarPassword(password);
      await this.registrar('INICIO_FALLIDO', usuario, { email });
      throw new UnauthorizedException(CREDENCIALES_INVALIDAS);
    }

    await this.comprobarPassword(usuario, password, CREDENCIALES_INVALIDAS);
    await this.prisma.usuario.update({
      where: { id: usuario.id },
      data: { ultimoAcceso: new Date() },
    });
    await this.registrar('INICIO_SESION', usuario);
    return this.tokens.issue(usuario.id, {
      method: 'password',
      claims: { amr: ['pwd'] },
    });
  }

  refrescar(refreshToken: string): Promise<TokenPair> {
    return this.tokens.refresh(refreshToken, {
      claims: async (claims, id) => {
        const activo = await this.prisma.usuario.count({
          where: { id, activo: true },
        });
        if (!activo) throw new RefreshTokenError('invalid');
        return claims;
      },
    });
  }

  async logout(usuario: UsuarioSesion, refreshToken: string): Promise<void> {
    await this.tokens.revoke(refreshToken);
    await this.registrar('CIERRE_SESION', usuario);
  }

  /** Cierra las demás sesiones y devuelve tokens nuevos para esta. */
  async cambiarPassword(
    { id }: UsuarioSesion,
    { actual, nueva }: CambiarPasswordDto,
  ): Promise<TokenPair> {
    const usuario = await this.prisma.usuario.findUniqueOrThrow({
      where: { id },
    });
    await this.comprobarPassword(usuario, actual);
    const passwordHash = await cifrarPassword(nueva);
    await this.prisma.transaccion((tx) =>
      tx.usuario.update({
        where: { id },
        data: { passwordHash, debeCambiarPassword: false },
      }),
    );
    await this.tokens.revokeAll(id);
    return this.tokens.issue(id, {
      method: 'password',
      claims: { amr: ['pwd'] },
    });
  }

  /**
   * Cuenta el intento antes de verificar la contraseña, en una escritura
   * atómica: muchas peticiones a la vez no consiguen más de MAX_INTENTOS
   * comprobaciones.
   */
  private async comprobarPassword(
    usuario: Usuario,
    password: string,
    mensajeInvalida?: string,
  ) {
    const ahora = new Date();
    const where = { id: usuario.id };
    // Bloqueo cumplido: la cuenta empieza de cero.
    await this.prisma.usuario.updateMany({
      where: { ...where, bloqueadoHasta: { lte: ahora } },
      data: { intentosFallidos: 0, bloqueadoHasta: null },
    });
    const { intentosFallidos } = await this.prisma.usuario.update({
      where,
      data: { intentosFallidos: { increment: 1 } },
      select: { intentosFallidos: true },
    });

    if (intentosFallidos <= MAX_INTENTOS) {
      if (await verificarPassword(password, usuario.passwordHash)) {
        await this.prisma.usuario.update({
          where,
          data: { intentosFallidos: 0, bloqueadoHasta: null },
        });
        return;
      }
      await this.registrar('INICIO_FALLIDO', usuario);
    }

    if (intentosFallidos >= MAX_INTENTOS) {
      const { count } = await this.prisma.usuario.updateMany({
        where: { ...where, bloqueadoHasta: null },
        data: {
          bloqueadoHasta: new Date(ahora.getTime() + MINUTOS_BLOQUEO * 60_000),
        },
      });
      if (count) await this.registrar('BLOQUEO', usuario);
      throw new UnauthorizedException(CUENTA_BLOQUEADA);
    }
    if (mensajeInvalida) throw new UnauthorizedException(mensajeInvalida);
    throw new BadRequestException('La contraseña actual no es correcta');
  }

  private async registrar(
    accion: 'INICIO_SESION' | 'INICIO_FALLIDO' | 'BLOQUEO' | 'CIERRE_SESION',
    usuario: { id: string } | null,
    despues?: { email: string },
  ) {
    await this.prisma.auditoria.create({
      data: {
        accion,
        entidad: 'Usuario',
        entidadId: usuario?.id,
        usuarioId: usuario?.id,
        despues,
      },
    });
  }
}

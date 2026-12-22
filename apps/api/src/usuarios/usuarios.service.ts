import { BadRequestException, Injectable } from '@nestjs/common';
import { AuthenticationContext, TokenService } from '@nestjs/authentication';
import { cifrarPassword } from '../auth/passwords.js';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CrearUsuarioDto, EditarUsuarioDto } from './usuarios.dto.js';

const select = {
  id: true,
  nombre: true,
  email: true,
  rol: true,
  activo: true,
  sedeId: true,
  sede: { select: { nombre: true } },
  creadoEn: true,
  ultimoAcceso: true,
  bloqueadoHasta: true,
  debeCambiarPassword: true,
} satisfies Prisma.UsuarioSelect;

@Injectable()
export class UsuariosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
    private readonly contexto: AuthenticationContext<UsuarioSesion>,
  ) {}

  listar() {
    return this.prisma.usuario.findMany({
      select,
      orderBy: [{ activo: 'desc' }, { nombre: 'asc' }],
    });
  }

  obtener(id: string) {
    return this.prisma.usuario.findUniqueOrThrow({ where: { id }, select });
  }

  async crear({ password, ...datos }: CrearUsuarioDto) {
    const passwordHash = await cifrarPassword(password);
    return this.prisma.transaccion((tx) =>
      tx.usuario.create({
        data: { ...datos, passwordHash, debeCambiarPassword: true },
        select,
      }),
    );
  }

  async editar(id: string, datos: EditarUsuarioDto) {
    const yo = this.contexto.requireUser();
    // Así siempre queda al menos un administrador activo.
    if (
      id === yo.id &&
      (datos.activo === false || (datos.rol && datos.rol !== yo.rol))
    ) {
      throw new BadRequestException(
        'No puedes desactivar tu propia cuenta ni cambiar tu rol',
      );
    }
    const usuario = await this.prisma.transaccion((tx) =>
      tx.usuario.update({ where: { id }, data: datos, select }),
    );
    if (!usuario.activo) await this.tokens.revokeAll(id);
    return usuario;
  }

  /** Pone una contraseña temporal y cierra todas las sesiones del usuario. */
  async restablecerPassword(id: string, password: string) {
    const passwordHash = await cifrarPassword(password);
    const usuario = await this.prisma.transaccion((tx) =>
      tx.usuario.update({
        where: { id },
        data: {
          passwordHash,
          debeCambiarPassword: true,
          intentosFallidos: 0,
          bloqueadoHasta: null,
        },
        select,
      }),
    );
    await this.tokens.revokeAll(id);
    return usuario;
  }

  desbloquear(id: string) {
    return this.prisma.transaccion(async (tx) => {
      const usuario = await tx.usuario.update({
        where: { id },
        data: { intentosFallidos: 0, bloqueadoHasta: null },
        select,
      });
      await tx.auditoria.create({
        data: {
          accion: 'DESBLOQUEO',
          entidad: 'Usuario',
          entidadId: id,
          usuarioId: this.contexto.requireUser().id,
        },
      });
      return usuario;
    });
  }
}

import { Injectable } from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { ConsultaDto } from './consultas.dto.js';

const include = {
  optometrista: { select: { nombre: true } },
  paciente: { select: { id: true, nombres: true, apellidos: true } },
  receta: true,
} satisfies Prisma.ConsultaInclude;

@Injectable()
export class ConsultasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contexto: AuthenticationContext<UsuarioSesion>,
  ) {}

  obtener(id: string) {
    return this.prisma.consulta.findUniqueOrThrow({ where: { id }, include });
  }

  crear(pacienteId: string, datos: ConsultaDto) {
    const optometristaId = this.contexto.requireUser().id;
    return this.prisma.transaccion((tx) =>
      tx.consulta.create({
        data: { ...datos, pacienteId, optometristaId },
        include,
      }),
    );
  }

  /** No cambia al responsable ni la fecha; quién corrigió qué queda en la auditoría. */
  editar(id: string, data: ConsultaDto) {
    return this.prisma.transaccion((tx) =>
      tx.consulta.update({ where: { id }, data, include }),
    );
  }
}

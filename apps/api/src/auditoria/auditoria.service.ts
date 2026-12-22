import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { type FiltrosAuditoriaDto, POR_PAGINA } from './auditoria.dto.js';

@Injectable()
export class AuditoriaService {
  constructor(private readonly prisma: PrismaService) {}

  async listar({ pagina, desde, hasta, ...filtros }: FiltrosAuditoriaDto) {
    const where = { ...filtros, fecha: { gte: desde, lt: hasta } };
    const [total, registros] = await Promise.all([
      this.prisma.auditoria.count({ where }),
      this.prisma.auditoria.findMany({
        where,
        include: { usuario: { select: { nombre: true } } },
        orderBy: [{ fecha: 'desc' }, { id: 'desc' }],
        skip: (pagina - 1) * POR_PAGINA,
        take: POR_PAGINA,
      }),
    ]);
    return {
      total,
      pagina,
      paginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
      registros,
    };
  }
}

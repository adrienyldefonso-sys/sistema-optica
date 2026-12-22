import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CrearSedeDto, EditarSedeDto } from './sedes.dto.js';

@Injectable()
export class SedesService {
  constructor(private readonly prisma: PrismaService) {}

  listar() {
    return this.prisma.sede.findMany({
      orderBy: [{ activa: 'desc' }, { nombre: 'asc' }],
    });
  }

  crear(data: CrearSedeDto) {
    return this.prisma.transaccion((tx) => tx.sede.create({ data }));
  }

  editar(id: string, data: EditarSedeDto) {
    return this.prisma.transaccion((tx) =>
      tx.sede.update({ where: { id }, data }),
    );
  }
}

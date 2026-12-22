import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { idSchema } from '../comun/id.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  type CrearCalidadDto,
  crearCalidadSchema,
  type EditarCalidadDto,
  editarCalidadSchema,
} from './inventario.dto.js';

@Controller('inventario/calidades')
export class CalidadesController {
  constructor(private readonly prisma: PrismaService) {}

  @Permiso('inventario', 'ver')
  @Get()
  listar() {
    return this.prisma.calidadLuna.findMany({
      orderBy: [{ activa: 'desc' }, { nombre: 'asc' }],
    });
  }

  @Permiso('inventario', 'gestionar')
  @Post()
  crear(@Body({ schema: crearCalidadSchema }) data: CrearCalidadDto) {
    return this.prisma.transaccion((tx) => tx.calidadLuna.create({ data }));
  }

  @Permiso('inventario', 'gestionar')
  @Patch(':id')
  editar(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: editarCalidadSchema }) data: EditarCalidadDto,
  ) {
    return this.prisma.transaccion((tx) =>
      tx.calidadLuna.update({ where: { id }, data }),
    );
  }
}

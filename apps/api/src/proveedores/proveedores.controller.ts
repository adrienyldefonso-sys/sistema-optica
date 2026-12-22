import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { idSchema } from '../comun/id.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  type CrearProveedorDto,
  crearProveedorSchema,
  type EditarProveedorDto,
  editarProveedorSchema,
} from './proveedores.dto.js';

@Controller('proveedores')
export class ProveedoresController {
  constructor(private readonly prisma: PrismaService) {}

  /** Incluye los inactivos: siguen en las compras y movimientos antiguos. */
  @Permiso('compras', 'ver')
  @Get()
  listar() {
    return this.prisma.proveedor.findMany({ orderBy: { razonSocial: 'asc' } });
  }

  @Permiso('compras', 'ver')
  @Get(':id')
  obtener(@Param('id', { schema: idSchema }) id: string) {
    return this.prisma.proveedor.findUniqueOrThrow({ where: { id } });
  }

  @Permiso('compras', 'gestionar')
  @Post()
  crear(@Body({ schema: crearProveedorSchema }) data: CrearProveedorDto) {
    return this.prisma.transaccion((tx) => tx.proveedor.create({ data }));
  }

  @Permiso('compras', 'gestionar')
  @Put(':id')
  editar(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: editarProveedorSchema }) data: EditarProveedorDto,
  ) {
    return this.prisma.transaccion((tx) =>
      tx.proveedor.update({ where: { id }, data }),
    );
  }
}

import { Body, Controller, Get, Post } from '@nestjs/common';
import { Permiso } from '../permisos/permiso.decorator.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  type CrearProveedorDto,
  crearProveedorSchema,
} from './proveedores.dto.js';

/** Lo mínimo para registrar ingresos; el módulo de compras lo completa (RF-42). */
@Controller('proveedores')
export class ProveedoresController {
  constructor(private readonly prisma: PrismaService) {}

  @Permiso('compras', 'ver')
  @Get()
  listar() {
    return this.prisma.proveedor.findMany({ orderBy: { razonSocial: 'asc' } });
  }

  @Permiso('compras', 'gestionar')
  @Post()
  crear(@Body({ schema: crearProveedorSchema }) data: CrearProveedorDto) {
    return this.prisma.transaccion((tx) => tx.proveedor.create({ data }));
  }
}

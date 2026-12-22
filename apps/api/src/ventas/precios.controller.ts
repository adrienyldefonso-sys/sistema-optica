import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { idSchema } from '../comun/id.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  type LimiteDto,
  limiteSchema,
  type PrecioLunaDto,
  precioLunaSchema,
  type ServicioDto,
  servicioSchema,
} from './precios.dto.js';

/** Lista de precios de lunas y servicios, y descuento máximo por rol. La cambia el administrador. */
@Controller('precios')
export class PreciosController {
  constructor(private readonly prisma: PrismaService) {}

  @Permiso('ventas', 'ver')
  @Get()
  async listar() {
    const [lunas, servicios, limites] = await Promise.all([
      this.prisma.precioLuna.findMany({
        include: { calidad: { select: { nombre: true } } },
        orderBy: [
          { calidad: { nombre: 'asc' } },
          { tipoVision: 'asc' },
          { precio: 'asc' },
        ],
      }),
      this.prisma.servicio.findMany({
        orderBy: [{ activo: 'desc' }, { nombre: 'asc' }],
      }),
      this.prisma.limiteDescuento.findMany({ orderBy: { rol: 'asc' } }),
    ]);
    return { lunas, servicios, limites };
  }

  /** Crea el tramo, o cambia su precio si ya existe. */
  @Permiso('inventario', 'gestionar')
  @Post('lunas')
  guardarLuna(
    @Body({ schema: precioLunaSchema }) { precio, ...tramo }: PrecioLunaDto,
  ) {
    return this.prisma.transaccion((tx) =>
      tx.precioLuna.upsert({
        where: { calidadId_tipoVision_esferaHasta_cilindroHasta: tramo },
        create: { ...tramo, precio },
        update: { precio },
      }),
    );
  }

  @Permiso('inventario', 'gestionar')
  @Delete('lunas/:id')
  @HttpCode(204)
  async borrarLuna(@Param('id', { schema: idSchema }) id: string) {
    await this.prisma.transaccion((tx) =>
      tx.precioLuna.delete({ where: { id } }),
    );
  }

  @Permiso('inventario', 'gestionar')
  @Post('servicios')
  crearServicio(@Body({ schema: servicioSchema }) data: ServicioDto) {
    return this.prisma.transaccion((tx) => tx.servicio.create({ data }));
  }

  @Permiso('inventario', 'gestionar')
  @Put('servicios/:id')
  editarServicio(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: servicioSchema }) data: ServicioDto,
  ) {
    return this.prisma.transaccion((tx) =>
      tx.servicio.update({ where: { id }, data }),
    );
  }

  @Permiso('inventario', 'gestionar')
  @Put('limites')
  fijarLimite(@Body({ schema: limiteSchema }) { rol, porcentaje }: LimiteDto) {
    return this.prisma.transaccion((tx) =>
      tx.limiteDescuento.update({ where: { rol }, data: { porcentaje } }),
    );
  }
}

import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { idSchema } from '../comun/id.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import {
  type CambiarEstadoDto,
  cambiarEstadoSchema,
  type CostosDto,
  costosSchema,
  type EditarOrdenDto,
  editarOrdenSchema,
  type FiltrosOrdenesDto,
  filtrosOrdenesSchema,
} from './ordenes.dto.js';
import { OrdenesService } from './ordenes.service.js';

/** Las órdenes se crean al confirmar una venta con lunas: ver VentasService. */
@Controller('ordenes')
export class OrdenesController {
  constructor(private readonly ordenes: OrdenesService) {}

  @Permiso('ordenes', 'ver')
  @Get()
  listar(
    @CurrentUser() usuario: UsuarioSesion,
    @Query({ schema: filtrosOrdenesSchema }) filtros: FiltrosOrdenesDto,
  ) {
    return this.ordenes.listar(usuario, filtros);
  }

  @Permiso('ordenes', 'ver')
  @Get('laboratorios')
  laboratorios() {
    return this.ordenes.laboratorios();
  }

  @Permiso('ordenes', 'ver')
  @Get(':id')
  obtener(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.ordenes.obtener(usuario, id);
  }

  @Permiso('ordenes', 'ver')
  @Get(':id/pdf')
  async pdf(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    const { orden, contenido } = await this.ordenes.pdf(usuario, id);
    return new StreamableFile(contenido, {
      type: 'application/pdf',
      disposition: `inline; filename="orden-${orden.codigo}.pdf"`,
    });
  }

  @Permiso('ordenes', 'gestionar')
  @Patch(':id')
  editar(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: editarOrdenSchema }) datos: EditarOrdenDto,
  ) {
    return this.ordenes.editar(usuario, id, datos);
  }

  @Permiso('ordenes', 'gestionar')
  @Post(':id/estado')
  @HttpCode(200)
  cambiarEstado(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: cambiarEstadoSchema }) datos: CambiarEstadoDto,
  ) {
    return this.ordenes.cambiarEstado(usuario, id, datos);
  }

  @Permiso('inventario', 'gestionar')
  @Get(':id/costos')
  costos(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.ordenes.costos(usuario, id);
  }

  @Permiso('inventario', 'gestionar')
  @Put(':id/costos')
  fijarCostos(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: costosSchema }) datos: CostosDto,
  ) {
    return this.ordenes.fijarCostos(usuario, id, datos);
  }
}

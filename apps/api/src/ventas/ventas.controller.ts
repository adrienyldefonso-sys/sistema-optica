import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { idSchema } from '../comun/id.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import { numeroVenta } from './numero.js';
import {
  type AnularDto,
  anularSchema,
  type ConfirmarDto,
  confirmarSchema,
  type DevolucionDto,
  devolucionSchema,
  type FiltrosVentasDto,
  filtrosVentasSchema,
  type OpcionesLunasDto,
  opcionesLunasSchema,
  type PagosDto,
  pagosSchema,
  type VentaDto,
  ventaSchema,
} from './ventas.dto.js';
import { VentasService } from './ventas.service.js';

/** Cotizaciones y ventas de la sede del usuario. */
@Controller('ventas')
export class VentasController {
  constructor(private readonly ventas: VentasService) {}

  @Permiso('ventas', 'ver')
  @Get()
  listar(
    @CurrentUser() usuario: UsuarioSesion,
    @Query({ schema: filtrosVentasSchema }) filtros: FiltrosVentasDto,
  ) {
    return this.ventas.listar(usuario, filtros);
  }

  @Permiso('ventas', 'ver')
  @Get('por-cobrar')
  porCobrar(@CurrentUser() usuario: UsuarioSesion) {
    return this.ventas.porCobrar(usuario);
  }

  @Permiso('ventas', 'ver')
  @Get('opciones-lunas')
  opciones(
    @CurrentUser() usuario: UsuarioSesion,
    @Query({ schema: opcionesLunasSchema }) datos: OpcionesLunasDto,
  ) {
    return this.ventas.opcionesDeLunas(usuario, datos);
  }

  @Permiso('ventas', 'ver')
  @Get(':id')
  obtener(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.ventas.obtener(usuario, id);
  }

  @Permiso('ventas', 'ver')
  @Get(':id/pdf')
  async pdf(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    const { venta, contenido } = await this.ventas.pdf(usuario, id);
    return new StreamableFile(contenido, {
      type: 'application/pdf',
      disposition: `inline; filename="${numeroVenta(venta.numero)}.pdf"`,
    });
  }

  @Permiso('ventas', 'gestionar')
  @Post()
  cotizar(
    @CurrentUser() usuario: UsuarioSesion,
    @Body({ schema: ventaSchema }) datos: VentaDto,
  ) {
    return this.ventas.cotizar(usuario, datos);
  }

  @Permiso('ventas', 'gestionar')
  @Put(':id')
  editar(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: ventaSchema }) datos: VentaDto,
  ) {
    return this.ventas.editar(usuario, id, datos);
  }

  @Permiso('ventas', 'gestionar')
  @Post(':id/confirmar')
  @HttpCode(200)
  confirmar(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: confirmarSchema }) datos: ConfirmarDto,
  ) {
    return this.ventas.confirmar(usuario, id, datos);
  }

  @Permiso('ventas', 'gestionar')
  @Post(':id/pagos')
  @HttpCode(200)
  pagar(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: pagosSchema }) { pagos }: PagosDto,
  ) {
    return this.ventas.pagar(usuario, id, pagos);
  }

  @Permiso('ventas', 'gestionar')
  @Post(':id/anular')
  @HttpCode(200)
  anular(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: anularSchema }) datos: AnularDto,
  ) {
    return this.ventas.anular(usuario, id, datos);
  }

  @Permiso('ventas', 'gestionar')
  @Post(':id/devoluciones')
  @HttpCode(200)
  devolver(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: devolucionSchema }) datos: DevolucionDto,
  ) {
    return this.ventas.devolver(usuario, id, datos);
  }
}

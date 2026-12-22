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
import { crearComprobantePdf } from './comprobante-pdf.js';
import {
  type DatosFiscalesDto,
  datosFiscalesSchema,
  type EmitirDto,
  emitirSchema,
  type FiltrosComprobantesDto,
  filtrosComprobantesSchema,
  type NotaDto,
  notaSchema,
  type VentaDto,
  ventaSchema,
} from './facturacion.dto.js';
import { FacturacionService } from './facturacion.service.js';

/** Boletas, facturas y notas de crédito de la sede del usuario (RF-35). */
@Controller('comprobantes')
export class FacturacionController {
  constructor(private readonly facturacion: FacturacionService) {}

  @Permiso('ventas', 'ver')
  @Get()
  listar(
    @CurrentUser() usuario: UsuarioSesion,
    @Query({ schema: filtrosComprobantesSchema })
    filtros: FiltrosComprobantesDto,
  ) {
    return this.facturacion.listar(usuario, filtros);
  }

  @Permiso('ventas', 'ver')
  @Get('por-emitir')
  porEmitir(@CurrentUser() usuario: UsuarioSesion) {
    return this.facturacion.porEmitir(usuario);
  }

  @Permiso('ventas', 'ver')
  @Get('preparar')
  preparar(
    @CurrentUser() usuario: UsuarioSesion,
    @Query({ schema: ventaSchema }) { ventaId }: VentaDto,
  ) {
    return this.facturacion.preparar(usuario, ventaId);
  }

  @Permiso('ventas', 'ver')
  @Get('datos-fiscales')
  datosFiscales() {
    return this.facturacion.datosFiscales();
  }

  /** Son datos de la empresa: los cambia quien administra las sedes. */
  @Permiso('sedes', 'gestionar')
  @Put('datos-fiscales')
  guardarDatosFiscales(
    @Body({ schema: datosFiscalesSchema }) datos: DatosFiscalesDto,
  ) {
    return this.facturacion.guardarDatosFiscales(datos);
  }

  @Permiso('ventas', 'ver')
  @Get(':id')
  obtener(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.facturacion.obtener(usuario, id);
  }

  @Permiso('ventas', 'ver')
  @Get(':id/pdf')
  async pdf(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    const comprobante = await this.facturacion.obtener(usuario, id);
    const { serie, numero } = comprobante;
    return new StreamableFile(await crearComprobantePdf(comprobante), {
      type: 'application/pdf',
      disposition: `inline; filename="${serie}-${numero}.pdf"`,
    });
  }

  @Permiso('ventas', 'gestionar')
  @Post()
  emitir(
    @CurrentUser() usuario: UsuarioSesion,
    @Body({ schema: emitirSchema }) datos: EmitirDto,
  ) {
    return this.facturacion.emitir(usuario, datos);
  }

  @Permiso('ventas', 'gestionar')
  @Post(':id/notas')
  emitirNota(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: notaSchema }) datos: NotaDto,
  ) {
    return this.facturacion.emitirNota(usuario, id, datos);
  }

  @Permiso('ventas', 'gestionar')
  @Post(':id/reintentar')
  @HttpCode(200)
  reintentar(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.facturacion.reintentar(usuario, id);
  }
}

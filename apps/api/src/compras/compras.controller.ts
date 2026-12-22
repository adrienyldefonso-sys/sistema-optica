import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { idSchema } from '../comun/id.js';
import { type MatrizDto, matrizSchema } from '../inventario/inventario.dto.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import {
  type ArticulosCompraDto,
  articulosCompraSchema,
  type BuscarArticulosDto,
  buscarArticulosSchema,
  type CierreDto,
  cierreSchema,
  type DatosCompraDto,
  datosCompraSchema,
  type FiltrosComprasDto,
  filtrosComprasSchema,
  type LunasCompraDto,
  lunasCompraSchema,
  type RecepcionDto,
  recepcionSchema,
} from './compras.dto.js';
import { crearOrdenCompraPdf } from './orden-pdf.js';
import { ComprasService } from './compras.service.js';

/** Órdenes de compra de la sede del usuario (RF-42). */
@Controller('compras')
export class ComprasController {
  constructor(private readonly compras: ComprasService) {}

  @Permiso('compras', 'ver')
  @Get()
  listar(
    @CurrentUser() usuario: UsuarioSesion,
    @Query({ schema: filtrosComprasSchema }) filtros: FiltrosComprasDto,
  ) {
    return this.compras.listar(usuario, filtros);
  }

  @Permiso('compras', 'ver')
  @Get('sugerencias')
  sugerencias(
    @CurrentUser() usuario: UsuarioSesion,
    @Query({ schema: matrizSchema }) producto: MatrizDto,
  ) {
    return this.compras.sugerencias(usuario, producto);
  }

  @Permiso('compras', 'ver')
  @Get('articulos')
  articulos(
    @CurrentUser() usuario: UsuarioSesion,
    @Query({ schema: buscarArticulosSchema }) filtros: BuscarArticulosDto,
  ) {
    return this.compras.articulos(usuario, filtros);
  }

  @Permiso('compras', 'ver')
  @Get(':id')
  obtener(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.compras.obtener(usuario, id);
  }

  @Permiso('compras', 'ver')
  @Get(':id/pdf')
  async pdf(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    const orden = await this.compras.obtener(usuario, id);
    return new StreamableFile(await crearOrdenCompraPdf(orden), {
      type: 'application/pdf',
      disposition: `inline; filename="orden-de-compra-${orden.numero}.pdf"`,
    });
  }

  @Permiso('compras', 'gestionar')
  @Post()
  crear(
    @CurrentUser() usuario: UsuarioSesion,
    @Body({ schema: datosCompraSchema }) datos: DatosCompraDto,
  ) {
    return this.compras.crear(usuario, datos);
  }

  @Permiso('compras', 'gestionar')
  @Put(':id')
  editar(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: datosCompraSchema }) datos: DatosCompraDto,
  ) {
    return this.compras.editar(usuario, id, datos);
  }

  @Permiso('compras', 'gestionar')
  @Put(':id/lunas')
  ponerLunas(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: lunasCompraSchema }) datos: LunasCompraDto,
  ) {
    return this.compras.ponerLunas(usuario, id, datos);
  }

  @Permiso('compras', 'gestionar')
  @Put(':id/articulos')
  ponerArticulos(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: articulosCompraSchema }) datos: ArticulosCompraDto,
  ) {
    return this.compras.ponerArticulos(usuario, id, datos);
  }

  @Permiso('compras', 'gestionar')
  @Post(':id/pedir')
  pedir(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.compras.pedir(usuario, id);
  }

  @Permiso('compras', 'gestionar')
  @Post(':id/recepciones')
  recibir(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: recepcionSchema }) datos: RecepcionDto,
  ) {
    return this.compras.recibir(usuario, id, datos);
  }

  @Permiso('compras', 'gestionar')
  @Post(':id/cerrar')
  cerrar(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: cierreSchema }) datos: CierreDto,
  ) {
    return this.compras.cerrar(usuario, id, datos);
  }
}

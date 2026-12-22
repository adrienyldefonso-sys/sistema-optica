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
import { type PaginaQuery, paginaQuery } from '../comun/paginas.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import {
  type ConteoArticuloDto,
  conteoArticuloSchema,
  type CrearArticuloDto,
  crearArticuloSchema,
  type EditarArticuloDto,
  editarArticuloSchema,
  type EtiquetasDto,
  etiquetasSchema,
  type FiltrosArticulosDto,
  filtrosArticulosSchema,
  type IngresoArticuloDto,
  ingresoArticuloSchema,
  type SalidaArticuloDto,
  salidaArticuloSchema,
} from './articulos.dto.js';
import { ArticulosService } from './articulos.service.js';

/** Monturas, accesorios y lentes de contacto de la sede del usuario. */
@Controller('articulos')
export class ArticulosController {
  constructor(private readonly articulos: ArticulosService) {}

  @Permiso('inventario', 'ver')
  @Get()
  listar(
    @CurrentUser() usuario: UsuarioSesion,
    @Query({ schema: filtrosArticulosSchema }) filtros: FiltrosArticulosDto,
  ) {
    return this.articulos.listar(usuario, filtros);
  }

  @Permiso('inventario', 'ver')
  @Get('alertas')
  alertas(@CurrentUser() usuario: UsuarioSesion) {
    return this.articulos.alertas(usuario);
  }

  @Permiso('inventario', 'ver')
  @Get(':id')
  obtener(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.articulos.obtener(usuario, id);
  }

  @Permiso('inventario', 'ver')
  @Get(':id/movimientos')
  movimientos(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Query({ schema: paginaQuery }) { pagina }: PaginaQuery,
  ) {
    return this.articulos.movimientos(usuario, id, pagina);
  }

  @Permiso('inventario', 'ver')
  @Get(':id/etiquetas')
  async etiquetas(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Query({ schema: etiquetasSchema }) opciones: EtiquetasDto,
  ) {
    const { contenido } = await this.articulos.etiquetas(usuario, id, opciones);
    return new StreamableFile(contenido, {
      type: 'application/pdf',
      disposition: 'inline; filename="etiquetas.pdf"',
    });
  }

  @Permiso('inventario', 'gestionar')
  @Post()
  crear(
    @CurrentUser() usuario: UsuarioSesion,
    @Body({ schema: crearArticuloSchema }) datos: CrearArticuloDto,
  ) {
    return this.articulos.crear(usuario, datos);
  }

  @Permiso('inventario', 'gestionar')
  @Put(':id')
  editar(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: editarArticuloSchema }) datos: EditarArticuloDto,
  ) {
    return this.articulos.editar(usuario, id, datos);
  }

  @Permiso('inventario', 'gestionar')
  @Post(':id/ingresos')
  ingresar(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: ingresoArticuloSchema }) datos: IngresoArticuloDto,
  ) {
    return this.articulos.ingresar(usuario, id, datos);
  }

  @Permiso('inventario', 'gestionar')
  @Post(':id/salidas')
  retirar(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: salidaArticuloSchema }) datos: SalidaArticuloDto,
  ) {
    return this.articulos.retirar(usuario, id, datos);
  }

  @Permiso('inventario', 'gestionar')
  @Post(':id/conteos')
  contar(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: conteoArticuloSchema }) datos: ConteoArticuloDto,
  ) {
    return this.articulos.contar(usuario, id, datos);
  }
}

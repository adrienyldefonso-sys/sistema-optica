import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { idSchema } from '../comun/id.js';
import { type PaginaQuery, paginaQuery } from '../comun/paginas.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import {
  type AbrirCajaDto,
  abrirCajaSchema,
  type CerrarCajaDto,
  cerrarCajaSchema,
  type MovimientoCajaDto,
  movimientoCajaSchema,
} from './caja.dto.js';
import { CajaService } from './caja.service.js';

/** La caja de la sede del usuario (RF-34). */
@Controller('caja')
export class CajaController {
  constructor(private readonly caja: CajaService) {}

  @Permiso('caja', 'ver')
  @Get('actual')
  actual(@CurrentUser() usuario: UsuarioSesion) {
    return this.caja.actual(usuario);
  }

  @Permiso('caja', 'ver')
  @Get('cierres')
  listar(
    @CurrentUser() usuario: UsuarioSesion,
    @Query({ schema: paginaQuery }) { pagina }: PaginaQuery,
  ) {
    return this.caja.listar(usuario, pagina);
  }

  @Permiso('caja', 'ver')
  @Get(':id')
  obtener(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.caja.obtener(usuario, id);
  }

  @Permiso('caja', 'gestionar')
  @Post('abrir')
  abrir(
    @CurrentUser() usuario: UsuarioSesion,
    @Body({ schema: abrirCajaSchema }) datos: AbrirCajaDto,
  ) {
    return this.caja.abrir(usuario, datos);
  }

  @Permiso('caja', 'gestionar')
  @Post('movimientos')
  mover(
    @CurrentUser() usuario: UsuarioSesion,
    @Body({ schema: movimientoCajaSchema }) datos: MovimientoCajaDto,
  ) {
    return this.caja.mover(usuario, datos);
  }

  @Permiso('caja', 'gestionar')
  @Post('cerrar')
  cerrar(
    @CurrentUser() usuario: UsuarioSesion,
    @Body({ schema: cerrarCajaSchema }) datos: CerrarCajaDto,
  ) {
    return this.caja.cerrar(usuario, datos);
  }
}

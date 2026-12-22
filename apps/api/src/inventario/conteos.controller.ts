import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { idSchema } from '../comun/id.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import { ConteosService } from './conteos.service.js';
import {
  type LineasConteoDto,
  lineasConteoSchema,
  type MatrizDto,
  matrizSchema,
} from './inventario.dto.js';

/** Inventario físico (RF-25). */
@Permiso('inventario', 'gestionar')
@Controller('inventario/conteos')
export class ConteosController {
  constructor(private readonly conteos: ConteosService) {}

  @Get()
  listar(@CurrentUser() usuario: UsuarioSesion) {
    return this.conteos.listar(usuario);
  }

  @Get(':id')
  obtener(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.conteos.obtener(usuario, id);
  }

  @Post()
  abrir(
    @CurrentUser() usuario: UsuarioSesion,
    @Body({ schema: matrizSchema }) datos: MatrizDto,
  ) {
    return this.conteos.abrir(usuario, datos);
  }

  @Put(':id/lineas')
  guardar(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: lineasConteoSchema }) datos: LineasConteoDto,
  ) {
    return this.conteos.guardar(usuario, id, datos);
  }

  @Post(':id/aplicar')
  aplicar(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.conteos.aplicar(usuario, id);
  }

  @Post(':id/anular')
  anular(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.conteos.anular(usuario, id);
  }
}

import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import { TableroService } from './tablero.service.js';

@Controller('tablero')
export class TableroController {
  constructor(private readonly tablero: TableroService) {}

  /** Lo abren todos los roles; cada sección se envía solo a quien puede verla. */
  @Permiso('inventario', 'ver')
  @Get()
  ver(@CurrentUser() usuario: UsuarioSesion) {
    return this.tablero.ver(usuario);
  }
}

import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import { AvisosService } from './avisos.service.js';
import {
  type AvisosVistosDto,
  avisosVistosSchema,
  type PaginaAvisosDto,
  paginaAvisosSchema,
} from './inventario.dto.js';

/** Qué lunas se vendieron, para quien gestiona su stock. */
@Permiso('lunas', 'gestionar')
@Controller('inventario/avisos')
export class AvisosController {
  constructor(private readonly avisos: AvisosService) {}

  @Get()
  listar(
    @CurrentUser() usuario: UsuarioSesion,
    @Query({ schema: paginaAvisosSchema }) { pagina }: PaginaAvisosDto,
  ) {
    return this.avisos.listar(usuario, pagina);
  }

  /** Liviano: el menú lo consulta cada poco. */
  @Get('pendientes')
  pendientes(@CurrentUser() usuario: UsuarioSesion) {
    return this.avisos.pendientes(usuario);
  }

  @HttpCode(204)
  @Post('vistos')
  marcarVistos(
    @CurrentUser() usuario: UsuarioSesion,
    @Body({ schema: avisosVistosSchema }) { hasta }: AvisosVistosDto,
  ) {
    return this.avisos.marcarVistos(usuario, new Date(hasta));
  }
}

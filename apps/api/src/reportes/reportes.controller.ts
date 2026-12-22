import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import {
  type PeriodoDto,
  periodoSchema,
  type SinRotacionDto,
  sinRotacionSchema,
} from './reportes.dto.js';
import { ReportesService } from './reportes.service.js';

/** Todo se refiere a la sede del usuario. */
@Controller('reportes')
export class ReportesController {
  constructor(private readonly reportes: ReportesService) {}

  @Permiso('reportes', 'ver')
  @Get('ventas')
  ventas(
    @CurrentUser() usuario: UsuarioSesion,
    @Query({ schema: periodoSchema }) periodo: PeriodoDto,
  ) {
    return this.reportes.ventas(usuario, periodo);
  }

  @Permiso('reportes', 'ver')
  @Get('margen')
  margen(
    @CurrentUser() usuario: UsuarioSesion,
    @Query({ schema: periodoSchema }) periodo: PeriodoDto,
  ) {
    return this.reportes.margen(usuario, periodo);
  }

  @Permiso('reportes', 'ver')
  @Get('sin-rotacion')
  sinRotacion(
    @CurrentUser() usuario: UsuarioSesion,
    @Query({ schema: sinRotacionSchema }) filtros: SinRotacionDto,
  ) {
    return this.reportes.sinRotacion(usuario, filtros);
  }
}

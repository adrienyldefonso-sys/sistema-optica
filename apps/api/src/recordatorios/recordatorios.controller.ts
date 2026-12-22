import { Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { Permiso } from '../permisos/permiso.decorator.js';
import { type FiltrosDto, filtrosSchema } from './recordatorios.dto.js';
import { RecordatoriosService } from './recordatorios.service.js';

@Controller('recordatorios')
export class RecordatoriosController {
  constructor(private readonly recordatorios: RecordatoriosService) {}

  @Permiso('recordatorios', 'ver')
  @Get()
  listar(@Query({ schema: filtrosSchema }) filtros: FiltrosDto) {
    return this.recordatorios.listar(filtros);
  }

  /** Lo mismo que hace la tarea programada, sin esperar a que le toque. */
  @Permiso('recordatorios', 'gestionar')
  @Post('procesar')
  @HttpCode(200)
  procesar() {
    return this.recordatorios.procesar();
  }
}

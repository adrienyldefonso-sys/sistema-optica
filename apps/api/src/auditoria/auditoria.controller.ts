import { Controller, Get, Query } from '@nestjs/common';
import { Permiso } from '../permisos/permiso.decorator.js';
import {
  type FiltrosAuditoriaDto,
  filtrosAuditoriaSchema,
} from './auditoria.dto.js';
import { AuditoriaService } from './auditoria.service.js';

@Controller('auditoria')
export class AuditoriaController {
  constructor(private readonly auditoria: AuditoriaService) {}

  @Permiso('auditoria', 'ver')
  @Get()
  listar(
    @Query({ schema: filtrosAuditoriaSchema }) filtros: FiltrosAuditoriaDto,
  ) {
    return this.auditoria.listar(filtros);
  }
}

import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { idSchema } from '../comun/id.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import { type ConsultaDto, consultaSchema } from './consultas.dto.js';
import { ConsultasService } from './consultas.service.js';

@Controller()
export class ConsultasController {
  constructor(private readonly consultas: ConsultasService) {}

  @Permiso('clinica', 'ver')
  @Get('consultas/:id')
  obtener(@Param('id', { schema: idSchema }) id: string) {
    return this.consultas.obtener(id);
  }

  @Permiso('clinica', 'gestionar')
  @Post('pacientes/:id/consultas')
  crear(
    @Param('id', { schema: idSchema }) pacienteId: string,
    @Body({ schema: consultaSchema }) datos: ConsultaDto,
  ) {
    return this.consultas.crear(pacienteId, datos);
  }

  @Permiso('clinica', 'gestionar')
  @Put('consultas/:id')
  editar(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: consultaSchema }) datos: ConsultaDto,
  ) {
    return this.consultas.editar(id, datos);
  }
}

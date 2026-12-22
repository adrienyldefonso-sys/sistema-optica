import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { idSchema } from '../comun/id.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import {
  type AntecedentesDto,
  antecedentesSchema,
  type BuscarDto,
  buscarSchema,
  type PacienteDto,
  pacienteSchema,
} from './pacientes.dto.js';
import { PacientesService } from './pacientes.service.js';

@Controller('pacientes')
export class PacientesController {
  constructor(private readonly pacientes: PacientesService) {}

  @Permiso('pacientes', 'ver')
  @Get()
  buscar(@Query({ schema: buscarSchema }) filtros: BuscarDto) {
    return this.pacientes.buscar(filtros);
  }

  @Permiso('pacientes', 'ver')
  @Get(':id')
  obtener(@Param('id', { schema: idSchema }) id: string) {
    return this.pacientes.obtener(id);
  }

  @Permiso('clinica', 'ver')
  @Get(':id/historial')
  historial(
    @Param('id', { schema: idSchema }) id: string,
    @CurrentUser() usuario: UsuarioSesion,
  ) {
    return this.pacientes.historial(id, usuario);
  }

  @Permiso('pacientes', 'gestionar')
  @Post()
  crear(@Body({ schema: pacienteSchema }) datos: PacienteDto) {
    return this.pacientes.crear(datos);
  }

  @Permiso('pacientes', 'gestionar')
  @Put(':id')
  editar(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: pacienteSchema }) datos: PacienteDto,
  ) {
    return this.pacientes.editar(id, datos);
  }

  /** Dato clínico: el vendedor edita la ficha, pero no esto. */
  @Permiso('clinica', 'gestionar')
  @Put(':id/antecedentes')
  guardarAntecedentes(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: antecedentesSchema }) datos: AntecedentesDto,
  ) {
    return this.pacientes.guardarAntecedentes(id, datos);
  }
}

import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { idSchema } from '../comun/id.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import {
  type CrearSedeDto,
  crearSedeSchema,
  type EditarSedeDto,
  editarSedeSchema,
} from './sedes.dto.js';
import { SedesService } from './sedes.service.js';

@Controller('sedes')
export class SedesController {
  constructor(private readonly sedes: SedesService) {}

  @Permiso('sedes', 'ver')
  @Get()
  listar() {
    return this.sedes.listar();
  }

  @Permiso('sedes', 'gestionar')
  @Post()
  crear(@Body({ schema: crearSedeSchema }) datos: CrearSedeDto) {
    return this.sedes.crear(datos);
  }

  @Permiso('sedes', 'gestionar')
  @Patch(':id')
  editar(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: editarSedeSchema }) datos: EditarSedeDto,
  ) {
    return this.sedes.editar(id, datos);
  }
}

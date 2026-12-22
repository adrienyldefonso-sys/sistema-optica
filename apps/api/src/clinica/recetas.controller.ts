import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { idSchema } from '../comun/id.js';
import { type BuscarDto, buscarSchema } from '../pacientes/pacientes.dto.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import {
  type CrearRecetaQuery,
  crearRecetaQuery,
  type RecetaDto,
  recetaSchema,
} from './recetas.dto.js';
import { RecetasService } from './recetas.service.js';

@Controller()
export class RecetasController {
  constructor(private readonly recetas: RecetasService) {}

  @Permiso('clinica', 'ver')
  @Get('recetas')
  listar(@Query({ schema: buscarSchema }) filtros: BuscarDto) {
    return this.recetas.listar(filtros);
  }

  @Permiso('clinica', 'ver')
  @Get('recetas/:id')
  obtener(@Param('id', { schema: idSchema }) id: string) {
    return this.recetas.obtener(id);
  }

  @Permiso('clinica', 'ver')
  @Get('recetas/:id/pdf')
  async pdf(@Param('id', { schema: idSchema }) id: string) {
    const { receta, contenido } = await this.recetas.pdf(id);
    const fecha = receta.fecha.toISOString().slice(0, 10);
    return new StreamableFile(contenido, {
      type: 'application/pdf',
      disposition: `inline; filename="receta-${receta.paciente.numeroDocumento}-${fecha}.pdf"`,
    });
  }

  @Permiso('clinica', 'gestionar')
  @Post('pacientes/:id/recetas')
  crear(
    @Param('id', { schema: idSchema }) pacienteId: string,
    @Query({ schema: crearRecetaQuery }) { consultaId }: CrearRecetaQuery,
    @Body({ schema: recetaSchema }) datos: RecetaDto,
  ) {
    return this.recetas.crear(pacienteId, datos, consultaId);
  }

  @Permiso('clinica', 'gestionar')
  @Put('recetas/:id')
  editar(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: recetaSchema }) datos: RecetaDto,
  ) {
    return this.recetas.editar(id, datos);
  }
}

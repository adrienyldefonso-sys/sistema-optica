import { Module } from '@nestjs/common';
import { ArchivosController } from './archivos.controller.js';
import { ArchivosService } from './archivos.service.js';
import { ConsultasController } from './consultas.controller.js';
import { ConsultasService } from './consultas.service.js';
import { RecetasController } from './recetas.controller.js';
import { RecetasService } from './recetas.service.js';

/** Consultas, recetas y archivos del historial. */
@Module({
  controllers: [ConsultasController, RecetasController, ArchivosController],
  providers: [ConsultasService, RecetasService, ArchivosService],
})
export class ClinicaModule {}

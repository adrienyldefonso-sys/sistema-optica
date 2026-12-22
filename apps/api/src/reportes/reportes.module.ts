import { Module } from '@nestjs/common';
import { ReportesController } from './reportes.controller.js';
import { ReportesService } from './reportes.service.js';
import { TableroController } from './tablero.controller.js';
import { TableroService } from './tablero.service.js';

@Module({
  controllers: [ReportesController, TableroController],
  providers: [ReportesService, TableroService],
})
export class ReportesModule {}

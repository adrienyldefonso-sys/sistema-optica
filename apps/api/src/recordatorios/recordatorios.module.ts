import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { Mensajeria, MensajeriaDePrueba } from './mensajeria.js';
import { RecordatoriosController } from './recordatorios.controller.js';
import { RecordatoriosService } from './recordatorios.service.js';

@Module({
  imports: [
    // Las pruebas llaman a la tarea ellas mismas.
    ScheduleModule.forRoot({ cronJobs: process.env.NODE_ENV !== 'test' }),
  ],
  controllers: [RecordatoriosController],
  providers: [
    RecordatoriosService,
    { provide: Mensajeria, useClass: MensajeriaDePrueba },
  ],
})
export class RecordatoriosModule {}

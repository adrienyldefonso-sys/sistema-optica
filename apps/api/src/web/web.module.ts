import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { AgendaModule } from '../agenda/agenda.module.js';
import { MINUTO } from './limite.js';
import { PublicoController } from './publico.controller.js';
import { WebController } from './web.controller.js';
import { WebService } from './web.service.js';

@Module({
  imports: [
    AgendaModule,
    ThrottlerModule.forRoot([{ limit: 10, ttl: MINUTO }]),
  ],
  controllers: [WebController, PublicoController],
  providers: [WebService],
})
export class WebModule {}

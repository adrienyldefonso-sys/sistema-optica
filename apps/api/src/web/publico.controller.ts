import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Throttle } from '@nestjs/throttler';
import { type ReservaDto, reservaSchema } from '../agenda/agenda.dto.js';
import { AgendaService } from '../agenda/agenda.service.js';
import { LimitePorVisitante, MINUTO } from './limite.js';
import { codigoSchema } from './web.dto.js';
import { WebService } from './web.service.js';

/** Lo único que se puede pedir sin sesión, además de entrar. */
@Public()
@Controller('publico')
export class PublicoController {
  constructor(
    private readonly web: WebService,
    private readonly agenda: AgendaService,
  ) {}

  @Get('optica')
  optica() {
    return this.web.optica();
  }

  @Get('catalogo')
  catalogo() {
    return this.web.catalogo();
  }

  @Get('citas/disponibilidad')
  disponibilidad() {
    return this.agenda.disponibilidadWeb();
  }

  @UseGuards(LimitePorVisitante)
  @Throttle({ default: { limit: 5, ttl: MINUTO } })
  @Post('citas')
  reservar(@Body({ schema: reservaSchema }) datos: ReservaDto) {
    return this.agenda.reservarDesdeWeb(datos);
  }

  @UseGuards(LimitePorVisitante)
  @Throttle({ default: { limit: 10, ttl: MINUTO } })
  @Get('pedidos/:codigo')
  pedido(@Param('codigo', { schema: codigoSchema }) codigo: string) {
    return this.web.pedido(codigo);
  }
}

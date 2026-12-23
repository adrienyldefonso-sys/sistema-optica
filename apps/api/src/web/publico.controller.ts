import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Throttle } from '@nestjs/throttler';
import { LimitePorVisitante, MINUTO } from './limite.js';
import { codigoSchema } from './web.dto.js';
import { WebService } from './web.service.js';

/** Lo único que se puede pedir sin sesión, además de entrar. */
@Public()
@Controller('publico')
export class PublicoController {
  constructor(private readonly web: WebService) {}

  @Get('optica')
  optica() {
    return this.web.optica();
  }

  @Get('catalogo')
  catalogo() {
    return this.web.catalogo();
  }

  @UseGuards(LimitePorVisitante)
  @Throttle({ default: { limit: 10, ttl: MINUTO } })
  @Get('pedidos/:codigo')
  pedido(@Param('codigo', { schema: codigoSchema }) codigo: string) {
    return this.web.pedido(codigo);
  }
}

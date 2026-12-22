import { Module } from '@nestjs/common';
import { EmisorDePrueba, EmisorSunat } from './emisor-sunat.js';
import { EnviosService } from './envios.service.js';
import { FacturacionController } from './facturacion.controller.js';
import { FacturacionService } from './facturacion.service.js';

@Module({
  controllers: [FacturacionController],
  providers: [
    FacturacionService,
    EnviosService,
    { provide: EmisorSunat, useClass: EmisorDePrueba },
  ],
})
export class FacturacionModule {}

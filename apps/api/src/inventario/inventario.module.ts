import { Module } from '@nestjs/common';
import { AvisosController } from './avisos.controller.js';
import { AvisosService } from './avisos.service.js';
import { CalidadesController } from './calidades.controller.js';
import { ConteosController } from './conteos.controller.js';
import { ConteosService } from './conteos.service.js';
import { InventarioController } from './inventario.controller.js';
import { InventarioService } from './inventario.service.js';
import { KardexService } from './kardex.service.js';

@Module({
  controllers: [
    AvisosController,
    CalidadesController,
    ConteosController,
    InventarioController,
  ],
  providers: [AvisosService, InventarioService, ConteosService, KardexService],
  exports: [KardexService],
})
export class InventarioModule {}

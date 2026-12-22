import { Module } from '@nestjs/common';
import { CalidadesController } from './calidades.controller.js';
import { ConteosController } from './conteos.controller.js';
import { ConteosService } from './conteos.service.js';
import { InventarioController } from './inventario.controller.js';
import { InventarioService } from './inventario.service.js';
import { KardexService } from './kardex.service.js';

@Module({
  controllers: [CalidadesController, ConteosController, InventarioController],
  providers: [InventarioService, ConteosService, KardexService],
  exports: [KardexService],
})
export class InventarioModule {}

import { Module } from '@nestjs/common';
import { CajaModule } from '../caja/caja.module.js';
import { InventarioModule } from '../inventario/inventario.module.js';
import { OrdenesModule } from '../ordenes/ordenes.module.js';
import { PreciosController } from './precios.controller.js';
import { VentasController } from './ventas.controller.js';
import { VentasService } from './ventas.service.js';

@Module({
  imports: [InventarioModule, CajaModule, OrdenesModule],
  controllers: [VentasController, PreciosController],
  providers: [VentasService],
})
export class VentasModule {}

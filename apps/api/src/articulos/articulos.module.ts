import { Module } from '@nestjs/common';
import { InventarioModule } from '../inventario/inventario.module.js';
import { ArticulosController } from './articulos.controller.js';
import { ArticulosService } from './articulos.service.js';

@Module({
  imports: [InventarioModule],
  controllers: [ArticulosController],
  providers: [ArticulosService],
})
export class ArticulosModule {}

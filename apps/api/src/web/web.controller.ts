import { Body, Controller, Get, Put } from '@nestjs/common';
import { Permiso } from '../permisos/permiso.decorator.js';
import { type ConfiguracionDto, configuracionSchema } from './web.dto.js';
import { WebService } from './web.service.js';

@Controller('web/configuracion')
export class WebController {
  constructor(private readonly web: WebService) {}

  @Permiso('web', 'ver')
  @Get()
  obtener() {
    return this.web.configuracion();
  }

  @Permiso('web', 'gestionar')
  @Put()
  guardar(@Body({ schema: configuracionSchema }) datos: ConfiguracionDto) {
    return this.web.guardar(datos);
  }
}

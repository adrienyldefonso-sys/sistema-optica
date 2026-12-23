import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { idSchema } from '../comun/id.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import {
  type DisponibilidadDto,
  disponibilidadSchema,
  type FiltrosMovimientosDto,
  filtrosMovimientosSchema,
  type IngresoDto,
  ingresoSchema,
  type MatrizDto,
  matrizSchema,
  type MinimosDto,
  minimosSchema,
  type SalidaDto,
  salidaSchema,
} from './inventario.dto.js';
import { InventarioService } from './inventario.service.js';

/** Todo se refiere a la sede del usuario. */
@Controller('inventario')
export class InventarioController {
  constructor(private readonly inventario: InventarioService) {}

  @Permiso('inventario', 'ver')
  @Get('matriz')
  matriz(
    @CurrentUser() usuario: UsuarioSesion,
    @Query({ schema: matrizSchema }) filtros: MatrizDto,
  ) {
    return this.inventario.matriz(usuario, filtros);
  }

  @Permiso('inventario', 'ver')
  @Get('resumen')
  resumen(@CurrentUser() usuario: UsuarioSesion) {
    return this.inventario.resumen(usuario);
  }

  @Permiso('inventario', 'ver')
  @Get('disponibilidad')
  disponibilidad(
    @CurrentUser() usuario: UsuarioSesion,
    @Query({ schema: disponibilidadSchema }) receta: DisponibilidadDto,
  ) {
    return this.inventario.disponibilidad(usuario, receta);
  }

  @Permiso('inventario', 'ver')
  @Get('alertas')
  alertas(@CurrentUser() usuario: UsuarioSesion) {
    return this.inventario.alertas(usuario);
  }

  @Permiso('inventario', 'ver')
  @Get('movimientos')
  movimientos(
    @CurrentUser() usuario: UsuarioSesion,
    @Query({ schema: filtrosMovimientosSchema }) filtros: FiltrosMovimientosDto,
  ) {
    return this.inventario.movimientos(usuario, filtros);
  }

  @Permiso('inventario', 'ver')
  @Get('lunas/:id')
  luna(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.inventario.luna(usuario, id);
  }

  @Permiso('inventario', 'gestionar')
  @Get('valorizacion')
  valorizacion(@CurrentUser() usuario: UsuarioSesion) {
    return this.inventario.valorizacion(usuario);
  }

  @Permiso('lunas', 'gestionar')
  @Post('ingresos')
  ingresar(
    @CurrentUser() usuario: UsuarioSesion,
    @Body({ schema: ingresoSchema }) datos: IngresoDto,
  ) {
    return this.inventario.ingresar(usuario, datos);
  }

  @Permiso('inventario', 'gestionar')
  @Post('lunas/:id/salidas')
  retirar(
    @CurrentUser() usuario: UsuarioSesion,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: salidaSchema }) datos: SalidaDto,
  ) {
    return this.inventario.retirar(usuario, id, datos);
  }

  @Permiso('lunas', 'gestionar')
  @Post('minimos')
  fijarMinimos(
    @CurrentUser() usuario: UsuarioSesion,
    @Body({ schema: minimosSchema }) datos: MinimosDto,
  ) {
    return this.inventario.fijarMinimos(usuario, datos);
  }
}

import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { idSchema } from '../comun/id.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import {
  type BloqueoDto,
  bloqueoSchema,
  type CitaDto,
  type CitasDePacienteDto,
  citaSchema,
  citasDePacienteSchema,
  type DiaDto,
  diaSchema,
  type EstadoCitaDto,
  estadoCitaSchema,
  type HorarioDto,
  horarioSchema,
} from './agenda.dto.js';
import { AgendaService } from './agenda.service.js';

@Controller()
export class AgendaController {
  constructor(private readonly agenda: AgendaService) {}

  @Permiso('agenda', 'ver')
  @Get('agenda')
  delDia(
    @Query({ schema: diaSchema }) { dia }: DiaDto,
    @CurrentUser() usuario: UsuarioSesion,
  ) {
    return this.agenda.delDia(dia, usuario);
  }

  @Permiso('agenda', 'ver')
  @Get('agenda/horarios')
  horarios(@CurrentUser() usuario: UsuarioSesion) {
    return this.agenda.horarios(usuario);
  }

  /** Cada optometrista cambia el suyo; el administrador, el de todos. */
  @Permiso('agenda', 'gestionar')
  @Put('agenda/horarios/:id')
  @HttpCode(204)
  guardarHorario(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: horarioSchema }) datos: HorarioDto,
    @CurrentUser() usuario: UsuarioSesion,
  ) {
    return this.agenda.guardarHorario(id, datos, usuario);
  }

  @Permiso('agenda', 'gestionar')
  @Post('agenda/bloqueos')
  crearBloqueo(
    @Body({ schema: bloqueoSchema }) datos: BloqueoDto,
    @CurrentUser() usuario: UsuarioSesion,
  ) {
    return this.agenda.crearBloqueo(datos, usuario);
  }

  @Permiso('agenda', 'gestionar')
  @Delete('agenda/bloqueos/:id')
  @HttpCode(204)
  borrarBloqueo(
    @Param('id', { schema: idSchema }) id: string,
    @CurrentUser() usuario: UsuarioSesion,
  ) {
    return this.agenda.borrarBloqueo(id, usuario);
  }

  @Permiso('agenda', 'ver')
  @Get('citas')
  dePaciente(
    @Query({ schema: citasDePacienteSchema })
    { pacienteId }: CitasDePacienteDto,
  ) {
    return this.agenda.dePaciente(pacienteId);
  }

  @Permiso('agenda', 'ver')
  @Get('citas/:id')
  obtener(@Param('id', { schema: idSchema }) id: string) {
    return this.agenda.obtener(id);
  }

  @Permiso('agenda', 'gestionar')
  @Post('citas')
  crear(@Body({ schema: citaSchema }) datos: CitaDto) {
    return this.agenda.crear(datos);
  }

  @Permiso('agenda', 'gestionar')
  @Put('citas/:id')
  editar(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: citaSchema }) datos: CitaDto,
  ) {
    return this.agenda.editar(id, datos);
  }

  @Permiso('agenda', 'gestionar')
  @Patch('citas/:id/estado')
  cambiarEstado(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: estadoCitaSchema }) datos: EstadoCitaDto,
  ) {
    return this.agenda.cambiarEstado(id, datos);
  }
}

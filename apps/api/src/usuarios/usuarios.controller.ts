import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { idSchema } from '../comun/id.js';
import { Permiso } from '../permisos/permiso.decorator.js';
import {
  type CrearUsuarioDto,
  crearUsuarioSchema,
  type EditarUsuarioDto,
  editarUsuarioSchema,
  type RestablecerPasswordDto,
  restablecerPasswordSchema,
} from './usuarios.dto.js';
import { UsuariosService } from './usuarios.service.js';

@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuarios: UsuariosService) {}

  @Permiso('usuarios', 'ver')
  @Get()
  listar() {
    return this.usuarios.listar();
  }

  @Permiso('usuarios', 'ver')
  @Get(':id')
  obtener(@Param('id', { schema: idSchema }) id: string) {
    return this.usuarios.obtener(id);
  }

  @Permiso('usuarios', 'gestionar')
  @Post()
  crear(@Body({ schema: crearUsuarioSchema }) datos: CrearUsuarioDto) {
    return this.usuarios.crear(datos);
  }

  @Permiso('usuarios', 'gestionar')
  @Patch(':id')
  editar(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: editarUsuarioSchema }) datos: EditarUsuarioDto,
  ) {
    return this.usuarios.editar(id, datos);
  }

  @Permiso('usuarios', 'gestionar')
  @Post(':id/restablecer-password')
  @HttpCode(200)
  restablecerPassword(
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: restablecerPasswordSchema })
    { password }: RestablecerPasswordDto,
  ) {
    return this.usuarios.restablecerPassword(id, password);
  }

  @Permiso('usuarios', 'gestionar')
  @Post(':id/desbloquear')
  @HttpCode(200)
  desbloquear(@Param('id', { schema: idSchema }) id: string) {
    return this.usuarios.desbloquear(id);
  }
}

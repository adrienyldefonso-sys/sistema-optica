import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { PERMISOS } from '../permisos/matriz.js';
import {
  type CambiarPasswordDto,
  cambiarPasswordSchema,
  type LoginDto,
  loginSchema,
  type RefreshDto,
  refreshSchema,
} from './auth.dto.js';
import { AuthService } from './auth.service.js';
import type { UsuarioSesion } from './usuario-sesion.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body({ schema: loginSchema }) datos: LoginDto) {
    return this.auth.login(datos);
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  refrescar(@Body({ schema: refreshSchema }) { refreshToken }: RefreshDto) {
    return this.auth.refrescar(refreshToken);
  }

  @Can.Anyone()
  @Post('logout')
  @HttpCode(204)
  logout(
    @CurrentUser() usuario: UsuarioSesion,
    @Body({ schema: refreshSchema }) { refreshToken }: RefreshDto,
  ) {
    return this.auth.logout(usuario, refreshToken);
  }

  /** El usuario de la sesión y lo que puede hacer, para armar el menú. */
  @Can.Anyone()
  @Get('yo')
  yo(@CurrentUser() usuario: UsuarioSesion) {
    return { ...usuario, permisos: PERMISOS[usuario.rol] };
  }

  @Can.Anyone()
  @Post('cambiar-password')
  @HttpCode(200)
  cambiarPassword(
    @CurrentUser() usuario: UsuarioSesion,
    @Body({ schema: cambiarPasswordSchema }) datos: CambiarPasswordDto,
  ) {
    return this.auth.cambiarPassword(usuario, datos);
  }
}

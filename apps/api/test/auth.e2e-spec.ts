import type { INestApplication } from '@nestjs/common';
import { AuthenticationStorage } from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { MAX_INTENTOS } from '../src/auth/auth.service.js';
import { PrismaRefreshTokenStore } from '../src/auth/refresh-token.store.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  crearApp,
  crearUsuario,
  login,
  PASSWORD,
  sesionDe,
} from './utilidades.js';

describe('Autenticación (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await crearApp();
    prisma = app.get(PrismaService);
  });
  afterAll(() => app.close());

  const refrescar = (refreshToken: string) =>
    request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({ refreshToken });

  describe('inicio de sesión', () => {
    it('entrega tokens, y /auth/yo devuelve usuario y permisos sin el hash', async () => {
      const { http, usuario } = await sesionDe(app, 'VENDEDOR');
      const { body } = await http.get('/api/auth/yo').expect(200);
      expect(body).toMatchObject({
        id: usuario.id,
        rol: 'VENDEDOR',
        permisos: { ventas: 'gestionar', inventario: 'ver' },
      });
      expect(body.permisos.clinica).toBe('ver');
      expect(body.permisos).not.toHaveProperty('usuarios');
      expect(JSON.stringify(body)).not.toContain('argon2');
    });

    it('guarda la contraseña con argon2id', async () => {
      const { passwordHash } = await crearUsuario(app, 'VENDEDOR');
      expect(passwordHash).toMatch(/^\$argon2id\$/);
    });

    it('acepta el correo en mayúsculas', async () => {
      const { email } = await crearUsuario(app, 'VENDEDOR');
      await login(app, email.toUpperCase()).expect(200);
    });

    it('responde lo mismo a un correo desconocido y a una contraseña errada', async () => {
      const { email } = await crearUsuario(app, 'VENDEDOR');
      const errada = await login(app, email, 'otra-clave').expect(401);
      const desconocido = await login(app, 'nadie@prueba.pe').expect(401);
      expect(errada.body).toEqual(desconocido.body);
    });

    it('rechaza al usuario inactivo y corta su sesión abierta', async () => {
      const { http, usuario, refreshToken } = await sesionDe(app, 'VENDEDOR');
      await prisma.transaccionSistema((tx) =>
        tx.usuario.update({
          where: { id: usuario.id },
          data: { activo: false },
        }),
      );
      await login(app, usuario.email).expect(401);
      await http.get('/api/auth/yo').expect(401);
      await refrescar(refreshToken).expect(401);
    });
  });

  describe('bloqueo por intentos fallidos', () => {
    it(`bloquea al intento ${MAX_INTENTOS}, incluso con la contraseña correcta`, async () => {
      const { id, email } = await crearUsuario(app, 'VENDEDOR');
      for (let i = 1; i < MAX_INTENTOS; i++) {
        const { body } = await login(app, email, 'mala').expect(401);
        expect(body.message).toBe('Correo o contraseña incorrectos');
      }
      const quinto = await login(app, email, 'mala').expect(401);
      expect(quinto.body.message).toContain('Cuenta bloqueada');
      const correcta = await login(app, email).expect(401);
      expect(correcta.body.message).toContain('Cuenta bloqueada');
      expect(
        await prisma.auditoria.count({
          where: { entidadId: id, accion: 'BLOQUEO' },
        }),
      ).toBe(1);

      // Pasado el plazo, vuelve a entrar.
      await prisma.usuario.update({
        where: { id },
        data: { bloqueadoHasta: new Date(Date.now() - 1000) },
      });
      await login(app, email).expect(200);
    });

    it('un inicio correcto reinicia la cuenta de intentos', async () => {
      const { email } = await crearUsuario(app, 'VENDEDOR');
      for (let ronda = 0; ronda < 2; ronda++) {
        for (let i = 1; i < MAX_INTENTOS; i++) {
          await login(app, email, 'mala').expect(401);
        }
        await login(app, email).expect(200);
      }
    });

    it('intentos simultáneos no superan el límite de comprobaciones', async () => {
      const { id, email } = await crearUsuario(app, 'VENDEDOR');
      await Promise.all(
        Array.from({ length: 20 }, () => login(app, email, 'mala').expect(401)),
      );
      expect(
        await prisma.auditoria.count({
          where: { entidadId: id, accion: 'INICIO_FALLIDO' },
        }),
      ).toBe(MAX_INTENTOS);
      await login(app, email).expect(401);
    });

    it('el administrador puede desbloquear', async () => {
      const { http } = await sesionDe(app, 'ADMINISTRADOR');
      const { id, email } = await crearUsuario(app, 'VENDEDOR');
      for (let i = 0; i < MAX_INTENTOS; i++) await login(app, email, 'mala');
      await login(app, email).expect(401);
      await http.post(`/api/usuarios/${id}/desbloquear`).expect(200);
      await login(app, email).expect(200);
    });
  });

  describe('renovación y cierre', () => {
    it('rota el refresh token, y reutilizar uno viejo cierra la sesión', async () => {
      const { refreshToken } = await sesionDe(app, 'VENDEDOR');
      const { body } = await refrescar(refreshToken).expect(200);
      expect(body.refreshToken).not.toBe(refreshToken);
      await refrescar(refreshToken).expect(401);
      await refrescar(body.refreshToken).expect(401);
    });

    it('cerrar sesión invalida el refresh token', async () => {
      const { http, refreshToken } = await sesionDe(app, 'VENDEDOR');
      await http.post('/api/auth/logout').send({ refreshToken }).expect(204);
      await refrescar(refreshToken).expect(401);
    });

    it('cambiar la contraseña cierra las otras sesiones', async () => {
      const { http, usuario, refreshToken } = await sesionDe(app, 'VENDEDOR');
      const cambiar = (actual: string, nueva: string) =>
        http.post('/api/auth/cambiar-password').send({ actual, nueva });
      await cambiar('incorrecta', 'mi-clave-nueva').expect(400);
      await cambiar(PASSWORD, 'corta').expect(400);
      const { body } = await cambiar(PASSWORD, 'mi-clave-nueva').expect(200);
      await refrescar(refreshToken).expect(401);
      await refrescar(body.refreshToken).expect(200);
      await login(app, usuario.email).expect(401);
      await login(app, usuario.email, 'mi-clave-nueva').expect(200);
    });
  });

  describe('PrismaRefreshTokenStore cumple el contrato de la librería', () => {
    const casos = authenticationStoreContract(
      () => ({
        refreshTokens: new PrismaRefreshTokenStore(
          prisma,
          new AuthenticationStorage(),
        ),
      }),
      { contracts: ['refreshTokens'], concurrent: true },
    );
    it.each(casos)('$name', (caso) => caso.run());
  });
});

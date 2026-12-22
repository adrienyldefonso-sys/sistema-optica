import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { cifrarPassword } from '../src/auth/passwords.js';
import { configurarApp } from '../src/comun/configurar-app.js';
import type { Rol } from '../src/generated/prisma/enums.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

export const PASSWORD = 'clave-de-prueba';

export async function crearApp() {
  const modulo = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = modulo.createNestApplication<INestApplication<App>>();
  configurarApp(app);
  await app.init();
  return app;
}

let contador = 0;

/** Crea un usuario con el rol dado, sin pasar por la API. */
export async function crearUsuario(app: INestApplication<App>, rol: Rol) {
  const passwordHash = await cifrarPassword(PASSWORD);
  const email = `${rol.toLowerCase()}-${Date.now()}-${contador++}@prueba.pe`;
  return app.get(PrismaService).transaccionSistema(async (tx) => {
    const sede =
      (await tx.sede.findFirst()) ??
      (await tx.sede.create({ data: { nombre: 'Sede de prueba' } }));
    return tx.usuario.create({
      data: {
        nombre: `Prueba ${rol}`,
        email,
        passwordHash,
        rol,
        sedeId: sede.id,
      },
    });
  });
}

export function login(
  app: INestApplication<App>,
  email: string,
  password = PASSWORD,
) {
  return request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ email, password });
}

/** Crea un usuario, inicia su sesión y devuelve cómo hacer peticiones a su nombre. */
export async function sesionDe(app: INestApplication<App>, rol: Rol) {
  const usuario = await crearUsuario(app, rol);
  const { body } = await login(app, usuario.email).expect(200);
  const { accessToken, refreshToken } = body as {
    accessToken: string;
    refreshToken: string;
  };
  const http = request.agent(app.getHttpServer());
  http.set('Authorization', `Bearer ${accessToken}`);
  return { usuario, accessToken, refreshToken, http };
}

// Los archivos de pruebas comparten la base: cada uno empieza en otro número.
let documento = 10_000_000 + Math.floor(Math.random() * 80_000_000);

/** Un paciente adulto válido, con un DNI distinto en cada llamada. */
export const datosPaciente = (cambios: object = {}) => ({
  tipoDocumento: 'DNI',
  numeroDocumento: String(documento++),
  nombres: 'Ana',
  apellidos: 'Torres Vega',
  fechaNacimiento: '1990-05-20',
  consentimiento: true,
  ...cambios,
});

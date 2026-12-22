import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import {
  crearApp,
  crearUsuario,
  login,
  PASSWORD,
  sesionDe,
} from './utilidades.js';

describe('Usuarios, sedes y permisos (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await crearApp();
  });
  afterAll(() => app.close());

  it('sin sesión responde 401 y sin permiso 403', async () => {
    const rutas = ['/api/usuarios', '/api/sedes', '/api/auditoria'];
    for (const ruta of rutas) {
      await request(app.getHttpServer()).get(ruta).expect(401);
    }
    for (const rol of ['OPTOMETRISTA', 'VENDEDOR', 'TECNICO'] as const) {
      const { http } = await sesionDe(app, rol);
      for (const ruta of rutas) await http.get(ruta).expect(403);
      await http.post('/api/usuarios').send({}).expect(403);
    }
  });

  it('la persona nueva cambia su contraseña temporal antes de operar', async () => {
    const { http, usuario } = await sesionDe(app, 'ADMINISTRADOR');
    const email = `nuevo-${Date.now()}@prueba.pe`;
    const { body: creado } = await http
      .post('/api/usuarios')
      .send({
        nombre: 'Persona Nueva',
        email: ` ${email.toUpperCase()} `,
        rol: 'ADMINISTRADOR',
        sedeId: usuario.sedeId,
        password: 'clave-temporal',
      })
      .expect(201);
    expect(creado).toMatchObject({ email, debeCambiarPassword: true });
    expect(creado).not.toHaveProperty('passwordHash');

    const entrar = async (password: string) => {
      const { body } = await login(app, email, password).expect(200);
      return `Bearer ${body.accessToken}`;
    };
    const api = request(app.getHttpServer());
    const temporal = await entrar('clave-temporal');
    await api.get('/api/usuarios').set('Authorization', temporal).expect(403);
    await api
      .post('/api/auth/cambiar-password')
      .set('Authorization', temporal)
      .send({ actual: 'clave-temporal', nueva: 'clave-elegida' })
      .expect(200);
    const elegida = await entrar('clave-elegida');
    await api.get('/api/usuarios').set('Authorization', elegida).expect(200);
  });

  it('valida los datos y rechaza correos repetidos', async () => {
    const { http, usuario } = await sesionDe(app, 'ADMINISTRADOR');
    const datos = {
      nombre: 'Repetido',
      email: usuario.email,
      rol: 'VENDEDOR',
      sedeId: usuario.sedeId,
      password: PASSWORD,
    };
    await http.post('/api/usuarios').send(datos).expect(409);
    await http
      .post('/api/usuarios')
      .send({ ...datos, rol: 'JEFE' })
      .expect(400);
    await http
      .post('/api/usuarios')
      .send({
        ...datos,
        email: 'otro@prueba.pe',
        sedeId: '00000000-0000-4000-8000-000000000000',
      })
      .expect(400);
    await http
      .get('/api/usuarios/00000000-0000-4000-8000-000000000000')
      .expect(404);
  });

  it('un cambio de rol vale desde la siguiente petición', async () => {
    const { http: admin } = await sesionDe(app, 'ADMINISTRADOR');
    const { http, usuario } = await sesionDe(app, 'VENDEDOR');
    await http.get('/api/sedes').expect(403);
    await admin
      .patch(`/api/usuarios/${usuario.id}`)
      .send({ rol: 'ADMINISTRADOR' })
      .expect(200);
    await http.get('/api/sedes').expect(200);
  });

  it('un administrador no puede desactivarse ni quitarse el rol', async () => {
    const { http, usuario } = await sesionDe(app, 'ADMINISTRADOR');
    const editar = (datos: object) =>
      http.patch(`/api/usuarios/${usuario.id}`).send(datos);
    await editar({ activo: false }).expect(400);
    await editar({ rol: 'VENDEDOR' }).expect(400);
    await editar({ nombre: 'Otro Nombre' }).expect(200);
  });

  it('restablecer la contraseña desbloquea y cierra sesiones', async () => {
    const { http: admin } = await sesionDe(app, 'ADMINISTRADOR');
    const { usuario, refreshToken } = await sesionDe(app, 'TECNICO');
    await admin
      .post(`/api/usuarios/${usuario.id}/restablecer-password`)
      .send({ password: 'clave-temporal' })
      .expect(200);
    await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({ refreshToken })
      .expect(401);
    await login(app, usuario.email, 'clave-temporal').expect(200);
  });

  it('crea y edita sedes', async () => {
    const { http } = await sesionDe(app, 'ADMINISTRADOR');
    const { body } = await http
      .post('/api/sedes')
      .send({ nombre: 'Sede Norte' })
      .expect(201);
    await http
      .patch(`/api/sedes/${body.id}`)
      .send({ activa: false })
      .expect(200)
      .expect(({ body }) => expect(body.activa).toBe(false));
  });

  it('un usuario creado directamente entra con su contraseña', async () => {
    const { email } = await crearUsuario(app, 'TECNICO');
    await login(app, email).expect(200);
  });
});

import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { crearApp, crearUsuario, sesionDe } from './utilidades.js';

/** Tablas que no llevan auditoría a propósito. Las demás deben tener el trigger. */
const SIN_AUDITORIA = [
  '_prisma_migrations',
  'Auditoria',
  'RefreshToken',
  'SesionRevocada',
];

describe('Auditoría (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await crearApp();
    prisma = app.get(PrismaService);
  });
  afterAll(() => app.close());

  it('todas las tablas del negocio están auditadas', async () => {
    const sinTrigger = await prisma.$queryRaw<{ tabla: string }[]>`
      SELECT c.relname AS tabla FROM pg_class c
      WHERE c.relkind = 'r' AND c.relnamespace = 'public'::regnamespace
        AND NOT EXISTS (
          SELECT 1 FROM pg_trigger t
          WHERE t.tgrelid = c.oid AND t.tgfoid = 'auditar_cambio'::regproc
        )`;
    expect(sinTrigger.map((f) => f.tabla).sort()).toEqual(SIN_AUDITORIA.sort());
  });

  it('registra quién cambió qué, solo con las columnas que cambiaron', async () => {
    const { http, usuario } = await sesionDe(app, 'ADMINISTRADOR');
    const { body: sede } = await http
      .post('/api/sedes')
      .send({ nombre: 'Sede Sur' })
      .expect(201);
    await http.patch(`/api/sedes/${sede.id}`).send({ nombre: 'Sede Este' });

    const { body } = await http
      .get('/api/auditoria')
      .query({ entidad: 'Sede', entidadId: sede.id })
      .expect(200);
    expect(body.total).toBe(2);
    expect(body.registros[0]).toMatchObject({
      accion: 'ACTUALIZAR',
      usuarioId: usuario.id,
      usuario: { nombre: usuario.nombre },
      antes: { nombre: 'Sede Sur' },
      despues: { nombre: 'Sede Este' },
    });
    expect(body.registros[0].antes).toEqual({ nombre: 'Sede Sur' });
    expect(body.registros[1]).toMatchObject({ accion: 'CREAR', antes: null });
    const antiguedad = Date.now() - Date.parse(body.registros[0].fecha);
    expect(Math.abs(antiguedad)).toBeLessThan(60_000);
  });

  it('nunca guarda el hash de la contraseña', async () => {
    const { http } = await sesionDe(app, 'ADMINISTRADOR');
    const { id } = await crearUsuario(app, 'VENDEDOR');
    await http
      .post(`/api/usuarios/${id}/restablecer-password`)
      .send({ password: 'clave-temporal' })
      .expect(200);
    const registros = await prisma.auditoria.findMany({
      where: { entidadId: id },
    });
    expect(registros).toHaveLength(2);
    expect(JSON.stringify(registros)).not.toContain('argon2');
    expect(JSON.stringify(registros)).toContain('[oculto]');
  });

  it('rechaza escribir sin decir quién, y no deja nada si la transacción falla', async () => {
    await expect(
      prisma.sede.create({ data: { nombre: 'Anónima' } }),
    ).rejects.toThrow(/sin usuario/);
    await expect(
      prisma.transaccionSistema(async (tx) => {
        await tx.sede.create({ data: { nombre: 'Deshecha' } });
        throw new Error('falla');
      }),
    ).rejects.toThrow('falla');
    expect(
      await prisma.auditoria.count({
        where: { despues: { path: ['nombre'], equals: 'Deshecha' } },
      }),
    ).toBe(0);
  });

  it('no permite modificar ni borrar la bitácora', async () => {
    await expect(prisma.auditoria.deleteMany()).rejects.toThrow(/no se puede/);
    await expect(
      prisma.auditoria.updateMany({ data: { entidad: 'x' } }),
    ).rejects.toThrow(/no se puede/);
    await expect(prisma.$executeRaw`TRUNCATE "Auditoria"`).rejects.toThrow(
      /no se puede/,
    );
  });

  it('filtra por acción y valida los filtros', async () => {
    const { http, usuario } = await sesionDe(app, 'ADMINISTRADOR');
    const { body } = await http
      .get('/api/auditoria')
      .query({ accion: 'INICIO_SESION', usuarioId: usuario.id })
      .expect(200);
    expect(body.total).toBe(1);
    await http.get('/api/auditoria').query({ pagina: 0 }).expect(400);
  });
});

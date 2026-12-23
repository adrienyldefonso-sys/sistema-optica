import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import {
  diaDeSemana,
  hoyEnLima,
  instanteEnLima,
  sumarDias,
} from '../src/comun/fechas.js';
import { crearApp, sesionDe } from './utilidades.js';

describe('Agenda (e2e)', () => {
  let app: INestApplication<App>;
  let admin: Awaited<ReturnType<typeof sesionDe>>;
  let vendedor: typeof admin;
  let optometrista: typeof admin;
  const dia = sumarDias(hoyEnLima(), 7);
  const a = (hora: number, minuto = 0) =>
    instanteEnLima(dia, hora * 60 + minuto).toISOString();

  beforeAll(async () => {
    app = await crearApp();
    admin = await sesionDe(app, 'ADMINISTRADOR');
    vendedor = await sesionDe(app, 'VENDEDOR');
    optometrista = await sesionDe(app, 'OPTOMETRISTA');
  });
  afterAll(() => app.close());

  const cita = (cambios: object = {}) => ({
    nombre: 'Luis Rojas',
    telefono: '987 654 321',
    optometristaId: optometrista.usuario.id,
    inicio: a(15),
    duracion: 30,
    ...cambios,
  });
  const horario = (
    quien: typeof admin,
    tramos: object[],
    id = optometrista.usuario.id,
  ) => quien.http.put(`/api/agenda/horarios/${id}`).send({ tramos });
  const manana = { diaSemana: diaDeSemana(dia), desde: 540, hasta: 660 };

  const horas = async () => {
    const { body } = await vendedor.http
      .get('/api/agenda')
      .query({ dia })
      .expect(200);
    return (
      body as { optometristas: { id: string; libres: string[] }[] }
    ).optometristas.find((o) => o.id === optometrista.usuario.id)?.libres;
  };

  it('no da dos citas a la misma hora, ni siquiera a la vez', async () => {
    const intentos = await Promise.all(
      [0, 10, 20].map((minuto) =>
        vendedor.http.post('/api/citas').send(cita({ inicio: a(15, minuto) })),
      ),
    );
    expect(intentos.map((r) => r.status).sort((x, y) => x - y)).toEqual([
      201, 409, 409,
    ]);
    await vendedor.http
      .post('/api/citas')
      .send(cita({ inicio: a(16) }))
      .expect(201);
    await vendedor.http
      .post('/api/citas')
      .send(cita({ inicio: instanteEnLima('2020-01-02', 600).toISOString() }))
      .expect(400);
  });

  it('cancelar libera la hora, y reactivar exige que siga libre', async () => {
    const { body } = await vendedor.http
      .post('/api/citas')
      .send(cita({ inicio: a(17) }))
      .expect(201);
    const estado = (id: string, valor: string) =>
      vendedor.http.patch(`/api/citas/${id}/estado`).send({ estado: valor });
    await estado(body.id, 'CANCELADA').expect(200);
    const otra = await vendedor.http
      .post('/api/citas')
      .send(cita({ inicio: a(17) }))
      .expect(201);
    await estado(body.id, 'CONFIRMADA').expect(409);
    await estado(otra.body.id, 'CANCELADA').expect(200);
    await estado(body.id, 'CONFIRMADA').expect(200);
  });

  it('cambia la hora sin chocar consigo misma', async () => {
    const { body } = await vendedor.http
      .post('/api/citas')
      .send(cita({ inicio: a(18) }))
      .expect(201);
    const mover = (minuto: number) =>
      vendedor.http
        .put(`/api/citas/${body.id}`)
        .send(cita({ inicio: a(18, minuto), notas: 'Llega tarde' }));
    expect((await mover(10).expect(200)).body.inicio).toBe(a(18, 10));
    await vendedor.http
      .put(`/api/citas/${body.id}`)
      .send(cita({ inicio: a(17) }))
      .expect(409);
  });

  it('cada optometrista cambia su horario; el vendedor, ninguno', async () => {
    const otro = await sesionDe(app, 'OPTOMETRISTA');
    await horario(vendedor, [manana]).expect(403);
    await horario(otro, [manana]).expect(403);
    await horario(optometrista, [
      manana,
      { ...manana, desde: 600, hasta: 720 },
    ]).expect(400);
    await horario(admin, [manana], vendedor.usuario.id).expect(400);
    await horario(optometrista, [manana]).expect(204);
  });

  it('la agenda muestra solo las horas que siguen libres', async () => {
    expect(await horas()).toEqual([a(9), a(9, 30), a(10), a(10, 30)]);
    await vendedor.http
      .post('/api/citas')
      .send(cita({ inicio: a(9) }))
      .expect(201);
    expect(await horas()).toEqual([a(9, 30), a(10), a(10, 30)]);
  });

  it('nadie da citas sin entrar al sistema', async () => {
    await request(app.getHttpServer())
      .post('/api/citas')
      .send(cita({ inicio: a(11) }))
      .expect(401);
  });

  it('un día bloqueado no se ofrece y avisa de las citas que ya tenía', async () => {
    const { body } = await optometrista.http
      .post('/api/agenda/bloqueos')
      .send({
        optometristaId: optometrista.usuario.id,
        desde: dia,
        hasta: dia,
        motivo: 'Capacitación',
      })
      .expect(201);
    expect(body.citasPendientes).toBeGreaterThan(0);
    expect(await horas()).toEqual([]);
    await vendedor.http
      .post('/api/citas')
      .send(cita({ inicio: a(20) }))
      .expect(409);
    await vendedor.http.delete(`/api/agenda/bloqueos/${body.id}`).expect(403);
    await optometrista.http
      .delete(`/api/agenda/bloqueos/${body.id}`)
      .expect(204);
  });
});

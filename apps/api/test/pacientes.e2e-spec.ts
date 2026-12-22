import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import { hoyEnLima } from '../src/comun/fechas.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { crearApp, datosPaciente, sesionDe } from './utilidades.js';

describe('Pacientes (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let vendedor: Awaited<ReturnType<typeof sesionDe>>['http'];
  let optometrista: typeof vendedor;

  beforeAll(async () => {
    app = await crearApp();
    prisma = app.get(PrismaService);
    vendedor = (await sesionDe(app, 'VENDEDOR')).http;
    optometrista = (await sesionDe(app, 'OPTOMETRISTA')).http;
  });
  afterAll(() => app.close());

  const crear = (cambios: object = {}) =>
    vendedor.post('/api/pacientes').send(datosPaciente(cambios));
  const buscar = async (texto: string) => {
    const { body } = await vendedor
      .get('/api/pacientes')
      .query({ buscar: texto })
      .expect(200);
    return body.pacientes.map((p: { id: string }) => p.id) as string[];
  };

  it('encuentra por documento, nombre sin tildes en cualquier orden, y teléfono', async () => {
    const { body } = await crear({
      nombres: 'José Ángel',
      apellidos: 'Ñahui Quispe',
      telefono: '987 654-321',
    }).expect(201);
    expect(body.telefono).toBe('987654321');
    for (const texto of [
      body.numeroDocumento,
      'jose nahui',
      'QUISPE José',
      '654321',
    ]) {
      expect(await buscar(texto)).toContain(body.id);
    }
    expect(await buscar('jose inexistente')).toEqual([]);
    expect(await buscar('%')).toEqual(await buscar(''));
  });

  it('valida el documento y no lo repite', async () => {
    await crear({ numeroDocumento: '1234567' }).expect(400);
    await crear({ fechaNacimiento: '2999-01-01' }).expect(400);
    const { body } = await crear().expect(201);
    const repetido = await crear({
      numeroDocumento: body.numeroDocumento,
    }).expect(409);
    expect(repetido.body.message).toContain('ya está registrado');
  });

  it('guarda cuándo se dio el consentimiento y permite retirarlo', async () => {
    const datos = datosPaciente({ consentimiento: true });
    const { body } = await vendedor
      .post('/api/pacientes')
      .send(datos)
      .expect(201);
    expect(body.consentimientoEn).not.toBeNull();
    const editar = (consentimiento: boolean) =>
      vendedor
        .put(`/api/pacientes/${body.id}`)
        .send({ ...datos, consentimiento })
        .expect(200);
    expect((await editar(true)).body.consentimientoEn).toBe(
      body.consentimientoEn,
    );
    expect((await editar(false)).body.consentimientoEn).toBeNull();
  });

  describe('menores de edad', () => {
    const menor = {
      fechaNacimiento: `${Number(hoyEnLima().slice(0, 4)) - 8}-01-01`,
    };
    const apoderado = (cambios: object = {}) => {
      const { tipoDocumento, numeroDocumento, nombres, apellidos } =
        datosPaciente(cambios);
      return {
        tipoDocumento,
        numeroDocumento,
        nombres,
        apellidos,
        parentesco: 'MADRE',
      };
    };

    it('exige apoderado y comparte el mismo entre hermanos', async () => {
      await crear(menor).expect(400);
      const madre = apoderado({ nombres: 'Rosa', apellidos: 'Díaz' });
      const uno = await crear({ ...menor, apoderado: madre }).expect(201);
      const dos = await crear({
        ...menor,
        apoderado: { ...madre, apellidos: 'diaz' },
      }).expect(201);
      expect(uno.body.apoderado.nombres).toBe('Rosa');
      expect(dos.body.apoderado.id).toBe(uno.body.apoderado.id);
      const { body } = await vendedor
        .get(`/api/pacientes/${uno.body.apoderado.id}`)
        .expect(200);
      expect(body.menores).toHaveLength(2);
    });

    it('no enlaza a otra persona por un documento mal escrito, ni a otro menor', async () => {
      const madre = apoderado({ nombres: 'Rosa' });
      const { body } = await crear({ ...menor, apoderado: madre }).expect(201);
      await crear({
        ...menor,
        apoderado: { ...madre, nombres: 'Carmen' },
      }).expect(409);
      await crear({
        ...menor,
        apoderado: { ...madre, ...identidad(body) },
      }).expect(400);
    });

    const identidad = (p: Record<string, string>) => ({
      numeroDocumento: p.numeroDocumento,
      nombres: p.nombres,
      apellidos: p.apellidos,
    });
  });

  it('los antecedentes solo los cambia el optometrista', async () => {
    const { body } = await crear().expect(201);
    const ruta = `/api/pacientes/${body.id}/antecedentes`;
    const datos = { diabetes: true, alergias: 'Penicilina' };
    await vendedor.put(ruta).send(datos).expect(403);
    await optometrista.put(ruta).send(datos).expect(200);
    const ficha = await vendedor.get(`/api/pacientes/${body.id}`).expect(200);
    expect(ficha.body.antecedentes).toMatchObject({
      diabetes: true,
      hipertension: false,
      alergias: 'Penicilina',
    });
  });

  it('busca en menos de 2 segundos con 50 000 pacientes (RF-02)', async () => {
    await prisma.transaccionSistema(
      (tx) => tx.$executeRaw`
        INSERT INTO "Paciente" ("id", "numeroDocumento", "nombres", "apellidos", "telefono")
        SELECT gen_random_uuid(), 'M' || i, 'Nombre' || i, 'Apellido' || (i % 997), (900000000 + i)::text
        FROM generate_series(1, 50000) AS i`,
    );
    for (const texto of ['nombre49999', 'apellido5 nombre', '900012345', 'a']) {
      const inicio = performance.now();
      expect((await buscar(texto)).length).toBeGreaterThan(0);
      expect(performance.now() - inicio).toBeLessThan(2000);
    }
  }, 60_000);
});

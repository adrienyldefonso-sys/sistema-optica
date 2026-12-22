import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import { hoyEnLima, unAnioDespues } from '../src/comun/fechas.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { crearApp, datosPaciente, sesionDe } from './utilidades.js';

type Sesion = Awaited<ReturnType<typeof sesionDe>>;

const ojo = { esfera: -1.25, cilindro: -0.5, eje: 90 };
const receta = {
  od: ojo,
  oi: { ...ojo, esfera: 0.75 },
  tipoVision: 'MONOFOCAL',
};
const consulta = {
  motivo: 'Visión borrosa',
  agudezaVisual: { od: { sinCorreccion: '20/60' }, oi: {} },
  diagnostico: 'Miopía',
};
const PDF = Buffer.from('%PDF-1.4 contenido de prueba');

describe('Historial clínico y recetas (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let admin: Sesion;
  let optometrista: Sesion;
  let vendedor: Sesion;
  let pacienteId: string;

  beforeAll(async () => {
    app = await crearApp();
    prisma = app.get(PrismaService);
    admin = await sesionDe(app, 'ADMINISTRADOR');
    optometrista = await sesionDe(app, 'OPTOMETRISTA');
    vendedor = await sesionDe(app, 'VENDEDOR');
  });
  afterAll(() => app.close());

  beforeEach(async () => {
    pacienteId = await nuevoPaciente();
  });

  const nuevoPaciente = async () => {
    const { body } = await vendedor.http
      .post('/api/pacientes')
      .send(datosPaciente())
      .expect(201);
    return body.id as string;
  };
  const crearReceta = (cambios: object = {}, consultaId?: string) =>
    optometrista.http
      .post(`/api/pacientes/${pacienteId}/recetas`)
      .query(consultaId ? { consultaId } : {})
      .send({ ...receta, ...cambios });
  const crearConsulta = () =>
    optometrista.http
      .post(`/api/pacientes/${pacienteId}/consultas`)
      .send(consulta);

  it('solo el optometrista registra; vendedor y administrador consultan (RNF-02)', async () => {
    const { body: c } = await crearConsulta().expect(201);
    const { body: r } = await crearReceta().expect(201);
    for (const { http } of [vendedor, admin]) {
      const escrituras = [
        http.post(`/api/pacientes/${pacienteId}/consultas`).send(consulta),
        http.put(`/api/consultas/${c.id}`).send(consulta),
        http.post(`/api/pacientes/${pacienteId}/recetas`).send(receta),
        http.put(`/api/recetas/${r.id}`).send(receta),
      ];
      for (const escritura of escrituras) await escritura.expect(403);
      for (const ruta of [
        `/api/consultas/${c.id}`,
        '/api/recetas',
        `/api/recetas/${r.id}`,
        `/api/recetas/${r.id}/pdf`,
        `/api/pacientes/${pacienteId}/historial`,
      ]) {
        await http.get(ruta).expect(200);
      }
    }
  });

  it('la receta lleva responsable, fecha y vencimiento a un año (RF-13)', async () => {
    const { body } = await crearReceta().expect(201);
    const hoy = hoyEnLima();
    expect(body.optometrista.nombre).toBe(optometrista.usuario.nombre);
    expect(body.fecha.slice(0, 10)).toBe(hoy);
    expect(body.vence.slice(0, 10)).toBe(unAnioDespues(hoy));
    await crearReceta({ vence: '2020-01-01' }).expect(400);
  });

  it('una consulta tiene una sola receta, y del mismo paciente', async () => {
    const { body } = await crearConsulta().expect(201);
    await crearReceta({}, body.id).expect(201);
    await crearReceta({}, body.id).expect(409);
    const ajena = await crearConsulta().expect(201);
    pacienteId = await nuevoPaciente();
    await crearReceta({}, ajena.body.id).expect(400);
  });

  it('corregir una receta conserva su fecha y queda en la auditoría', async () => {
    const { body } = await crearReceta({
      externa: true,
      fecha: '2025-03-10',
      especialistaExterno: 'Dra. Ruiz',
    }).expect(201);
    expect(body.vence.slice(0, 10)).toBe('2026-03-10');
    const { body: corregida } = await optometrista.http
      .put(`/api/recetas/${body.id}`)
      .send({ ...receta, od: { ...ojo, esfera: -1.5 } })
      .expect(200);
    expect(corregida.fecha.slice(0, 10)).toBe('2025-03-10');
    const cambio = await prisma.auditoria.findFirstOrThrow({
      where: { entidadId: body.id, accion: 'ACTUALIZAR' },
    });
    expect(cambio.usuarioId).toBe(optometrista.usuario.id);
    expect(cambio.antes).toMatchObject({ odEsfera: -1.25 });
    expect(cambio.despues).toMatchObject({ odEsfera: -1.5 });
  });

  it('una receta con orden de trabajo ya no se modifica; la compra sale en el historial', async () => {
    const { body } = await crearReceta().expect(201);
    await prisma.transaccionSistema(async (tx) => {
      const venta = await tx.venta.create({
        data: {
          pacienteId,
          sedeId: vendedor.usuario.sedeId,
          vendedorId: vendedor.usuario.id,
          validaHasta: new Date(),
          subtotal: 250,
          total: 250,
          saldo: 250,
          estado: 'PENDIENTE_PAGO',
        },
      });
      await tx.ordenTrabajo.create({
        data: {
          codigo: `OT-${venta.id}`,
          ventaId: venta.id,
          recetaId: body.id,
          fechaPrometida: new Date(),
        },
      });
    });
    await optometrista.http
      .put(`/api/recetas/${body.id}`)
      .send(receta)
      .expect(409);

    const historial = async ({ http }: Sesion) =>
      (await http.get(`/api/pacientes/${pacienteId}/historial`)).body;
    const visto = await historial(vendedor);
    expect(visto.recetas).toHaveLength(1);
    expect(visto.compras).toHaveLength(1);
    expect(visto.trabajos).toHaveLength(1);
    // El optometrista no trabaja con ventas: ve el trabajo, no los importes.
    const clinico = await historial(optometrista);
    expect(clinico.compras).toEqual([]);
    expect(clinico.trabajos).toHaveLength(1);
  });

  it('entrega la receta en PDF', async () => {
    const { body } = await crearReceta({
      observaciones: 'Uso permanente. '.repeat(37),
    }).expect(201);
    const pdf = await vendedor.http
      .get(`/api/recetas/${body.id}/pdf`)
      .buffer()
      .expect('Content-Type', 'application/pdf')
      .expect(200);
    const contenido = (pdf.body as Buffer).toString('latin1');
    expect(contenido.startsWith('%PDF-')).toBe(true);
    expect(contenido.match(/\/Type \/Page\b/g)).toHaveLength(1);
  });

  describe('archivos (RF-07)', () => {
    const subir = (
      { http }: Sesion,
      categoria: string,
      contenido = PDF,
      nombre = 'examen año 2026.pdf',
    ) =>
      http
        .post(`/api/pacientes/${pacienteId}/archivos`)
        .field('categoria', categoria)
        .attach('archivo', contenido, nombre);

    it('guarda, lista sin el contenido, descarga y borra', async () => {
      const { body } = await subir(optometrista, 'EXAMEN').expect(201);
      expect(body).toMatchObject({
        nombre: 'examen año 2026.pdf',
        tipo: 'application/pdf',
        tamano: PDF.length,
      });
      const lista = await vendedor.http
        .get(`/api/pacientes/${pacienteId}/archivos`)
        .expect(200);
      expect(lista.body).toHaveLength(1);
      expect(lista.body[0]).not.toHaveProperty('contenido');
      const descarga = await vendedor.http
        .get(`/api/archivos/${body.id}`)
        .buffer()
        .expect(200);
      expect(Buffer.compare(descarga.body as Buffer, PDF)).toBe(0);

      await vendedor.http.delete(`/api/archivos/${body.id}`).expect(403);
      await optometrista.http.delete(`/api/archivos/${body.id}`).expect(204);
      const registros = await prisma.auditoria.findMany({
        where: { entidadId: body.id },
      });
      expect(registros).toHaveLength(2);
      expect(JSON.stringify(registros)).not.toContain('contenido');
    });

    it('el vendedor solo adjunta consentimientos', async () => {
      await subir(vendedor, 'CONSENTIMIENTO').expect(201);
      await subir(vendedor, 'EXAMEN').expect(403);
    });

    it('rechaza otros tipos aunque la extensión diga PDF, y archivos grandes', async () => {
      const html = Buffer.from('<script>alert(1)</script>');
      await subir(optometrista, 'EXAMEN', html).expect(400);
      const grande = Buffer.concat([PDF, Buffer.alloc(8 * 1024 * 1024)]);
      await subir(optometrista, 'EXAMEN', grande).expect(413);
    });
  });
});

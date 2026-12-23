import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { aFecha, hoyEnLima, sumarDias } from '../src/comun/fechas.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { RecordatoriosService } from '../src/recordatorios/recordatorios.service.js';
import { crearApp, datosPaciente, sesionDe } from './utilidades.js';

const HORA = 60 * 60 * 1000;

describe('Web pública y recordatorios (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let admin: Awaited<ReturnType<typeof sesionDe>>;
  let optometrista: typeof admin;
  const publico = (ruta: string) =>
    request(app.getHttpServer()).get(`/api/publico/${ruta}`);
  const procesar = () => app.get(RecordatoriosService).procesar();

  beforeAll(async () => {
    app = await crearApp();
    prisma = app.get(PrismaService);
    admin = await sesionDe(app, 'ADMINISTRADOR');
    optometrista = await sesionDe(app, 'OPTOMETRISTA');
  });
  afterAll(() => app.close());

  const paciente = async (cambios: object = {}) => {
    const { body } = await admin.http
      .post('/api/pacientes')
      .send(datosPaciente(cambios))
      .expect(201);
    return body as { id: string; apoderado: { id: string } | null };
  };
  const receta = (pacienteId: string, fecha: string) =>
    prisma.transaccionSistema((tx) =>
      tx.receta.create({
        data: {
          pacienteId,
          optometristaId: optometrista.usuario.id,
          fecha: aFecha(fecha),
          vence: aFecha(sumarDias(fecha, 365)),
          tipoVision: 'MONOFOCAL',
          odEsfera: -1,
          odCilindro: 0,
          oiEsfera: -1,
          oiCilindro: 0,
        },
      }),
    );
  const orden = async (
    codigo: string,
    estado: 'LISTA' | 'EN_MONTAJE' | 'ANULADA',
    telefono: string | null = '944555666',
  ) => {
    const { id: pacienteId } = await paciente({ telefono });
    const { id: recetaId } = await receta(pacienteId, hoyEnLima());
    const { sedeId, id: vendedorId } = admin.usuario;
    return prisma.transaccionSistema(async (tx) => {
      const venta = await tx.venta.create({
        data: {
          sedeId,
          pacienteId,
          recetaId,
          vendedorId,
          validaHasta: aFecha(hoyEnLima()),
          subtotal: 200,
          total: 200,
          saldo: 200,
          estado: 'PENDIENTE_PAGO',
        },
      });
      return tx.ordenTrabajo.create({
        data: {
          codigo,
          estado,
          ventaId: venta.id,
          recetaId,
          fechaPrometida: aFecha(sumarDias(hoyEnLima(), 3)),
        },
      });
    });
  };
  const avisosDe = (pacienteId: string) =>
    prisma.recordatorio.findMany({ where: { pacienteId } });

  it('solo el administrador cambia los datos de la web, con enlaces https', async () => {
    const ruta = '/api/web/configuracion';
    const { body } = await admin.http.get(ruta).expect(200);
    expect(body.telefono).toBeNull();
    const datos = {
      ...body,
      telefono: '01 234-5678',
      horario: 'Lun a sáb',
      marcas: ['Fioralba', ' Fioralba ', 'Nueva'],
    };
    await optometrista.http.put(ruta).send(datos).expect(403);
    await admin.http
      .put(ruta)
      .send({ ...datos, facebook: 'javascript:alert(1)' })
      .expect(400);
    await admin.http.put(ruta).send(datos).expect(200);
    const web = await publico('optica').expect(200);
    expect(web.body).toMatchObject({
      telefono: '012345678',
      horario: 'Lun a sáb',
      marcas: ['Fioralba', 'Nueva'],
    });
    expect(web.body.sedes.length).toBeGreaterThan(0);
  });

  it('el catálogo muestra monturas con stock, sin costo ni cantidades', async () => {
    const montura = (marca: string, stock: number, activo = true) =>
      prisma.transaccionSistema((tx) =>
        tx.articulo.create({
          data: {
            sedeId: admin.usuario.sedeId,
            tipo: 'MONTURA',
            marca,
            modelo: 'M1',
            codigoBarras: `web-${marca}`,
            costoPromedio: 40,
            precio: 150,
            stock,
            activo,
            movimientos: {
              create: {
                tipo: 'INGRESO',
                cantidad: stock || 1,
                saldo: stock,
                usuarioId: admin.usuario.id,
              },
            },
          },
        }),
      );
    await montura('Disponible', 3);
    await montura('Agotada', 0);
    await montura('Retirada', 1, false);
    const { body } = await publico('catalogo').expect(200);
    // Otros archivos de pruebas también dejan monturas en la base.
    const mias = body.monturas.filter((m: { marca: string }) =>
      ['Disponible', 'Agotada', 'Retirada'].includes(m.marca),
    );
    expect(mias).toHaveLength(1);
    expect(mias[0]).toMatchObject({
      marca: 'Disponible',
      precio: null,
    });
    expect(JSON.stringify(body)).not.toMatch(/"(costo|stock)/);
  });

  it('consulta un pedido por su código, sin datos del paciente', async () => {
    await orden('AV-K7MP-2QRS', 'EN_MONTAJE');
    await orden('AV-ANUL-ADAS', 'ANULADA');
    for (const codigo of ['AV-K7MP-2QRS', 'avk7mp2qrs']) {
      const { body } = await publico(`pedidos/${codigo}`).expect(200);
      expect(body).toEqual({
        codigo: 'AV-K7MP-2QRS',
        estado: 'EN_MONTAJE',
        fechaPrometida: expect.any(String),
        fechaEntrega: null,
      });
    }
    await publico('pedidos/AV-ANUL-ADAS').expect(404);
    await publico('pedidos/123').expect(400);
    let ultimo = 200;
    for (let i = 0; i < 12; i++) {
      ({ status: ultimo } = await publico('pedidos/AV-XXXX-XXXX').set(
        'x-visitante',
        'curioso',
      ));
    }
    expect(ultimo).toBe(429);
  });

  it('avisa una sola vez del trabajo listo, y no envía nada en modo de prueba', async () => {
    const lista = await orden('AV-LSTA-2345', 'LISTA');
    await orden('AV-MNTJ-2345', 'EN_MONTAJE');
    await orden('AV-SNTL-2345', 'LISTA', null);
    await procesar();
    await procesar();
    const avisos = await prisma.recordatorio.findMany({
      where: { tipo: 'TRABAJO_LISTO' },
    });
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toMatchObject({
      clave: `orden:${lista.id}`,
      canal: 'WHATSAPP',
      destino: '944555666',
      estado: 'SIMULADO',
    });
    expect(avisos[0].mensaje).toContain('/pedido?codigo=AV-LSTA-2345');
  });

  it('recuerda la cita confirmada de mañana, y otra vez si cambia de hora', async () => {
    const { id, sedeId } = optometrista.usuario;
    const crear = (horas: number, estado: 'CONFIRMADA' | 'SOLICITADA') =>
      prisma.transaccionSistema((tx) =>
        tx.cita.create({
          data: {
            sedeId,
            optometristaId: id,
            nombre: 'Luis Rojas',
            telefono: '987654321',
            inicio: new Date(Date.now() + horas * HORA),
            fin: new Date(Date.now() + (horas + 0.5) * HORA),
            estado,
          },
        }),
      );
    const cita = await crear(20, 'CONFIRMADA');
    await crear(22, 'SOLICITADA');
    await crear(40, 'CONFIRMADA');
    const contar = async () => {
      await procesar();
      return prisma.recordatorio.count({ where: { tipo: 'CITA' } });
    };
    expect(await contar()).toBe(1);
    expect(await contar()).toBe(1);
    await prisma.transaccionSistema((tx) =>
      tx.cita.update({
        where: { id: cita.id },
        data: { inicio: new Date(Date.now() + 21 * HORA) },
      }),
    );
    expect(await contar()).toBe(2);
  });

  it('invita al control al año de la última receta, solo con autorización', async () => {
    const haceUnAnio = sumarDias(hoyEnLima(), -370);
    const con = async (cambios: object, ...fechas: string[]) => {
      const { id } = await paciente({ telefono: '955000111', ...cambios });
      for (const fecha of fechas) await receta(id, fecha);
      return id;
    };
    const toca = await con(
      { telefono: '', email: 'ana@prueba.pe' },
      haceUnAnio,
    );
    const reciente = await con({}, haceUnAnio, sumarDias(hoyEnLima(), -30));
    const antigua = await con({}, sumarDias(hoyEnLima(), -900));
    const sinPermiso = await con({ consentimiento: false }, haceUnAnio);
    const menor = await con(
      {
        nombres: 'Mateo',
        fechaNacimiento: sumarDias(hoyEnLima(), -3000),
        apoderado: {
          tipoDocumento: 'DNI',
          numeroDocumento: datosPaciente().numeroDocumento,
          nombres: 'Carla',
          apellidos: 'Torres',
          telefono: '966000222',
          parentesco: 'MADRE',
        },
      },
      haceUnAnio,
    );
    await procesar();
    expect(await avisosDe(toca)).toMatchObject([
      { tipo: 'CONTROL_ANUAL', canal: 'CORREO', destino: 'ana@prueba.pe' },
    ]);
    for (const id of [reciente, antigua, sinPermiso]) {
      expect(await avisosDe(id)).toEqual([]);
    }
    const [aviso] = await avisosDe(menor);
    expect(aviso.destino).toBe('966000222');
    expect(aviso.mensaje).toMatch(/^Hola, Carla\..*de Mateo/);
  });

  it('el optometrista ve los recordatorios pero no los procesa', async () => {
    const { body } = await optometrista.http
      .get('/api/recordatorios')
      .query({ tipo: 'CITA' })
      .expect(200);
    expect(body.modo).toBe('prueba');
    expect(body.total).toBe(2);
    await optometrista.http.post('/api/recordatorios/procesar').expect(403);
    await admin.http.post('/api/recordatorios/procesar').expect(200);
  });
});

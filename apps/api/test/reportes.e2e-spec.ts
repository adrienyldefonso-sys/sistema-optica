import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import { hoyEnLima, instanteEnLima } from '../src/comun/fechas.js';
import type { EstadoCita } from '../src/generated/prisma/enums.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { crearApp, sesionDe } from './utilidades.js';
import { crearVenta, devolver } from './ventas-de-prueba.js';

type Sesion = Awaited<ReturnType<typeof sesionDe>>;

describe('Reportes y tablero (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let admin: Sesion;
  let vendedor: Sesion;
  let sedeId: string;
  let numero = 0;

  beforeAll(async () => {
    app = await crearApp();
    prisma = app.get(PrismaService);
    admin = await sesionDe(app, 'ADMINISTRADOR');
    vendedor = await sesionDe(app, 'VENDEDOR');
    // Una sede propia: los demás archivos de pruebas comparten la primera.
    const { body } = await admin.http
      .post('/api/sedes')
      .send({ nombre: `Reportes ${Date.now()}` })
      .expect(201);
    sedeId = body.id;
    for (const { usuario } of [admin, vendedor]) {
      await admin.http
        .patch(`/api/usuarios/${usuario.id}`)
        .send({ sedeId })
        .expect(200);
    }
  });
  afterAll(() => app.close());

  async function nuevaCalidad() {
    const nombre = `Reporte ${Date.now()}-${numero++}`;
    const { body } = await admin.http
      .post('/api/inventario/calidades')
      .send({ nombre })
      .expect(201);
    return { id: body.id as string, nombre };
  }

  const vender = (datos: Omit<Parameters<typeof crearVenta>[1], 'sedeId'>) =>
    crearVenta(app, { sedeId, ...datos });

  const pedir = async (ruta: string, consulta: object = {}) =>
    (await admin.http.get(`/api/reportes/${ruta}`).query(consulta).expect(200))
      .body;

  it('suma ventas por día de Lima, vendedor, producto y método de pago', async () => {
    const calidad = await nuevaCalidad();
    const vendedorId = vendedor.usuario.id;
    // 23:30 del 10 de marzo en Lima, que en UTC ya es 11.
    const venta = await vender({
      vendedorId,
      fecha: '2025-03-11T04:30:00Z',
      descuento: 20,
      lineas: [
        {
          descripcion: 'Luna',
          cantidad: 2,
          precio: 50,
          costo: 20,
          calidadId: calidad.id,
        },
        { descripcion: 'Montaje', precio: 100 },
      ],
      pagos: [
        { metodo: 'EFECTIVO', monto: 60 },
        { metodo: 'YAPE', monto: 40 },
      ],
    });
    await vender({
      vendedorId: admin.usuario.id,
      fecha: '2025-03-12T15:00:00Z',
      lineas: [{ descripcion: 'Montaje', precio: 30 }],
      pagos: [{ metodo: 'EFECTIVO', monto: 30 }],
    });
    await vender({
      vendedorId,
      fecha: '2025-04-01T05:00:00Z', // ya es abril en Lima
      lineas: [{ descripcion: 'Montaje', precio: 999 }],
    });

    const marzo = { desde: '2025-03-01', hasta: '2025-03-31' };
    const reporte = await pedir('ventas', marzo);
    expect(reporte.resumen).toEqual({
      ventas: 2,
      descuento: '20.00',
      devuelto: '0.00',
      neto: '210.00',
      porCobrar: '80.00',
      cobrado: '130.00',
    });
    expect(reporte.porDia).toEqual([
      { dia: '2025-03-10', ventas: 1, neto: '180.00' },
      { dia: '2025-03-12', ventas: 1, neto: '30.00' },
    ]);
    expect(reporte.porVendedor).toMatchObject([
      { nombre: 'Prueba VENDEDOR', neto: '180.00' },
      { nombre: 'Prueba ADMINISTRADOR', neto: '30.00' },
    ]);
    // El descuento se reparte: 10 % en cada línea de la primera venta.
    expect(reporte.porProducto).toEqual([
      { grupo: 'SERVICIO', nombre: null, unidades: 2, neto: '120.00' },
      { grupo: 'LUNA', nombre: calidad.nombre, unidades: 2, neto: '90.00' },
    ]);
    expect(reporte.porMetodo).toEqual([
      { metodo: 'EFECTIVO', monto: '90.00' },
      { metodo: 'YAPE', monto: '40.00' },
    ]);

    // Devuelve una luna, que vuelve al stock: baja la venta y su costo.
    await devolver(app, vendedorId, venta.lineas[0], { importe: 45 });
    const despues = await pedir('ventas', marzo);
    expect(despues.resumen).toMatchObject({
      devuelto: '45.00',
      neto: '165.00',
    });
    const { calidades } = await pedir('margen', marzo);
    expect(calidades).toEqual([
      expect.objectContaining({
        id: calidad.id,
        unidades: 1,
        neto: '45.00',
        costo: '20.00',
        margen: '25.00',
        perdidas: 0,
      }),
    ]);
  });

  it('el margen aparta lo vendido sin costo y muestra las lunas perdidas', async () => {
    const calidad = await nuevaCalidad();
    const luna = { descripcion: 'Luna', precio: 80, calidadId: calidad.id };
    const venta = await vender({
      vendedorId: vendedor.usuario.id,
      lineas: [{ ...luna, costo: 30 }, luna],
    });
    // La que no vuelve al stock ya se gastó: su costo se queda.
    await devolver(app, vendedor.usuario.id, venta.lineas[0], {
      importe: 80,
      reingresa: false,
    });
    const producto = { calidadId: calidad.id, tipoVision: 'MONOFOCAL' };
    await admin.http
      .post('/api/inventario/ingresos')
      .send({
        ...producto,
        lineas: [{ esfera: 0, cilindro: 0, cantidad: 3, costoUnitario: 12 }],
      })
      .expect(201);
    const { body } = await admin.http
      .get('/api/inventario/matriz')
      .query(producto);
    await admin.http
      .post(`/api/inventario/lunas/${body.lunas[0].id}/salidas`)
      .send({ tipo: 'ROTURA', cantidad: 2, motivo: 'Se cayeron' })
      .expect(201);

    const { calidades } = await pedir('margen');
    expect(
      calidades.find((c: { id: string }) => c.id === calidad.id),
    ).toMatchObject({
      unidades: 1,
      sinCosto: 1,
      neto: '80.00',
      netoConCosto: '0.00',
      costo: '30.00',
      margen: '-30.00',
      perdidas: 2,
      costoPerdidas: '24.00',
    });
  });

  it('lista lo que no se vende hace tiempo, y no lo recién ingresado', async () => {
    const calidad = await nuevaCalidad();
    const variante = (esfera: number) =>
      prisma.transaccionSistema(async (tx) => {
        const { id } = await tx.lunaVariante.create({
          data: {
            sedeId,
            calidadId: calidad.id,
            tipoVision: 'MONOFOCAL',
            esfera,
            cilindro: 0,
          },
        });
        return id;
      });
    const mover = (
      lunaVarianteId: string,
      ...movimientos: ['INGRESO' | 'VENTA', number, number][]
    ) =>
      prisma.transaccionSistema(async (tx) => {
        let saldo = 0;
        for (const [tipo, cantidad, dias] of movimientos) {
          saldo += cantidad;
          await tx.movimientoInventario.create({
            data: {
              lunaVarianteId,
              tipo,
              cantidad,
              saldo,
              usuarioId: admin.usuario.id,
              fecha: new Date(Date.now() - dias * 86_400_000),
            },
          });
        }
        await tx.lunaVariante.update({
          where: { id: lunaVarianteId },
          data: { stockActual: saldo, costoPromedio: 10 },
        });
      });
    const quieta = await variante(-1);
    const olvidada = await variante(-2);
    await mover(quieta, ['INGRESO', 5, 200]);
    await mover(olvidada, ['INGRESO', 4, 300], ['VENTA', -1, 120]);
    await mover(await variante(-3), ['INGRESO', 4, 300], ['VENTA', -1, 5]);
    await mover(await variante(-4), ['INGRESO', 4, 10]);
    await mover(await variante(-5), ['INGRESO', 1, 300], ['VENTA', -1, 200]);

    const ids = async (dias?: number) =>
      (await pedir('sin-rotacion', { dias })).lunas.map(
        (l: { id: string }) => l.id,
      );
    expect(await ids()).toEqual([quieta, olvidada]);
    expect(await ids(150)).toEqual([quieta]);
    const { lunas } = await pedir('sin-rotacion');
    expect(lunas[0]).toMatchObject({
      stock: 5,
      valor: '50.00',
      ultimaVenta: null,
    });
  });

  it('rechaza periodos al revés o demasiado largos', async () => {
    const intentar = (desde: string, hasta: string) =>
      admin.http.get('/api/reportes/ventas').query({ desde, hasta });
    await intentar('2025-02-01', '2025-01-01').expect(400);
    await intentar('2020-01-01', '2025-01-01').expect(400);
    await intentar('ayer', '2025-01-01').expect(400);
  });

  it('el tablero muestra a cada rol lo que le corresponde', async () => {
    const antes = (await admin.http.get('/api/tablero').expect(200)).body;
    const suyas = (await vendedor.http.get('/api/tablero').expect(200)).body;
    await vender({
      vendedorId: vendedor.usuario.id,
      lineas: [{ descripcion: 'Montaje', precio: 70 }],
      pagos: [{ metodo: 'YAPE', monto: 50 }],
    });
    const { body } = await admin.http.get('/api/tablero').expect(200);
    expect(body.ventas.ventas).toBe(antes.ventas.ventas + 1);
    expect(Number(body.ventas.neto)).toBe(Number(antes.ventas.neto) + 70);
    expect(Number(body.ventas.cobrado)).toBe(Number(antes.ventas.cobrado) + 50);
    expect(Number(body.ventas.porCobrar)).toBe(
      Number(antes.ventas.porCobrar) + 20,
    );
    expect(body.ventas.porDia).toHaveLength(14);
    expect(body.ventas.porDia.at(-1)).toMatchObject({
      dia: hoyEnLima(),
      neto: body.ventas.neto,
    });
    expect(body).toMatchObject({
      misVentas: null,
      caja: { abierta: { abiertaPor: { nombre: expect.any(String) } } },
      ordenes: { pendientes: 0, atrasadas: 0, listas: 0 },
      compras: { porLlegar: 0 },
    });

    const { body: delVendedor } = await vendedor.http
      .get('/api/tablero')
      .expect(200);
    expect(delVendedor).toMatchObject({
      ventas: null,
      compras: null,
      misVentas: { ventas: suyas.misVentas.ventas + 1 },
    });
    const { http } = await sesionDe(app, 'OPTOMETRISTA');
    const { body: delOptometrista } = await http
      .get('/api/tablero')
      .expect(200);
    expect(delOptometrista).toMatchObject({
      ventas: null,
      misVentas: null,
      caja: null,
      stock: { lunas: expect.any(Number) },
    });
    await vendedor.http.get('/api/reportes/ventas').expect(403);
  });

  it('el tablero trae las citas de hoy: al optometrista, solo las suyas', async () => {
    const uno = await sesionDe(app, 'OPTOMETRISTA');
    const otro = await sesionDe(app, 'OPTOMETRISTA');
    for (const { usuario } of [uno, otro]) {
      await admin.http
        .patch(`/api/usuarios/${usuario.id}`)
        .send({ sedeId })
        .expect(200);
    }
    const alMediodia = instanteEnLima(hoyEnLima(), 12 * 60);
    const cita = (
      optometristaId: string,
      nombre: string,
      cambios: { estado?: EstadoCita; inicio?: Date; fin?: Date } = {},
    ) => ({
      sedeId,
      optometristaId,
      nombre,
      telefono: '999000111',
      // Una confirmada generaría un recordatorio en las otras pruebas.
      estado: 'ATENDIDA' as EstadoCita,
      inicio: alMediodia,
      fin: new Date(alMediodia.getTime() + 30 * 60_000),
      ...cambios,
    });
    const DIA = 24 * 60 * 60_000;
    await prisma.transaccionSistema((tx) =>
      tx.cita.createMany({
        data: [
          cita(uno.usuario.id, 'Suya'),
          cita(uno.usuario.id, 'Cancelada', { estado: 'CANCELADA' }),
          cita(uno.usuario.id, 'De mañana', {
            inicio: new Date(alMediodia.getTime() + DIA),
            fin: new Date(alMediodia.getTime() + DIA + 30 * 60_000),
          }),
          cita(otro.usuario.id, 'Ajena'),
        ],
      }),
    );
    const nombres = async ({ http }: Sesion) =>
      (await http.get('/api/tablero').expect(200)).body.citas
        .map((c: { nombre: string }) => c.nombre)
        .sort();
    expect(await nombres(uno)).toEqual(['Suya']);
    expect(await nombres(vendedor)).toEqual(['Ajena', 'Suya']);
  });
});

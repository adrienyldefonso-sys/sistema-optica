import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { crearApp, sesionDe } from './utilidades.js';

type Http = Awaited<ReturnType<typeof sesionDe>>['http'];

describe('Inventario de lunas (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let admin: Http;
  let sedeId: string;
  let proveedorId: string;
  let numero = 0;

  beforeAll(async () => {
    app = await crearApp();
    prisma = app.get(PrismaService);
    const sesion = await sesionDe(app, 'ADMINISTRADOR');
    admin = sesion.http;
    sedeId = sesion.usuario.sedeId;
    const { body } = await admin
      .post('/api/proveedores')
      .send({
        ruc: '20131312955',
        razonSocial: 'Distribuidora de prueba',
        tipo: 'DISTRIBUIDOR',
      })
      .expect(201);
    proveedorId = body.id;
  });
  afterAll(() => app.close());

  /** Cada prueba usa su propia calidad, para no compartir stock. */
  async function nuevaCalidad() {
    const { body } = await admin
      .post('/api/inventario/calidades')
      .send({ nombre: `Calidad ${Date.now()}-${numero++}` })
      .expect(201);
    return { calidadId: body.id as string, tipoVision: 'MONOFOCAL' };
  }

  const linea = (
    esfera: number,
    cilindro: number,
    cantidad: number,
    costoUnitario = 10,
  ) => ({ esfera, cilindro, cantidad, costoUnitario });

  const ingresar = (producto: object, ...lineas: object[]) =>
    admin
      .post('/api/inventario/ingresos')
      .send({ ...producto, proveedorId, documento: 'F001-1', lineas });

  async function lunas(producto: object) {
    const { body } = await admin
      .get('/api/inventario/matriz')
      .query(producto)
      .expect(200);
    return body.lunas as {
      id: string;
      esfera: string;
      cilindro: string;
      stockActual: number;
      stockMinimo: number;
    }[];
  }

  it('trae las tres calidades de la óptica con sus medidas de stock', async () => {
    const { body } = await admin.get('/api/inventario/calidades').expect(200);
    const rango = (nombre: string, cilindroMin: string) =>
      expect.objectContaining({
        nombre,
        esferaMin: '-5.5',
        esferaMax: '5.5',
        cilindroMin,
      });
    expect(body).toEqual(
      expect.arrayContaining([
        rango('Resina antireflex', '-4'),
        rango('Blue protect', '-6'),
        rango('Fotomatic blue', '-4'),
      ]),
    );
  });

  it('un ingreso suma stock, promedia el costo y queda en el kardex', async () => {
    const producto = await nuevaCalidad();
    await ingresar(producto, linea(-2, -0.5, 10, 8)).expect(201);
    await ingresar(producto, linea(-2, -0.5, 10, 10)).expect(201);

    const [luna, ...resto] = await lunas(producto);
    expect(resto).toEqual([]);
    expect(luna.stockActual).toBe(20);

    const { body: detalle } = await admin
      .get(`/api/inventario/lunas/${luna.id}`)
      .expect(200);
    expect(Number(detalle.costoPromedio)).toBe(9);

    const { body: kardex } = await admin
      .get('/api/inventario/movimientos')
      .query({ lunaVarianteId: luna.id })
      .expect(200);
    expect(kardex.registros).toMatchObject([
      { tipo: 'INGRESO', cantidad: 10, saldo: 20, costoUnitario: '10' },
      { tipo: 'INGRESO', cantidad: 10, saldo: 10, costoUnitario: '8' },
    ]);
    expect(kardex.registros[0]).toMatchObject({
      documento: 'F001-1',
      proveedor: { razonSocial: 'Distribuidora de prueba' },
      usuario: { nombre: 'Prueba ADMINISTRADOR' },
    });

    const { body: valor } = await admin
      .get('/api/inventario/valorizacion')
      .expect(200);
    expect(valor).toContainEqual(
      expect.objectContaining({
        calidadId: producto.calidadId,
        unidades: 20,
        sinCosto: 0,
        valor: '180.00',
      }),
    );
  });

  it('el cilindro positivo es la misma luna transpuesta', async () => {
    const producto = await nuevaCalidad();
    await ingresar(producto, linea(1, 0.5, 1)).expect(201);
    await ingresar(producto, linea(1.5, -0.5, 1)).expect(201);
    expect(await lunas(producto)).toMatchObject([
      { esfera: '1.5', cilindro: '-0.5', stockActual: 2 },
    ]);
  });

  it('valida medidas, documento y medidas repetidas, y no guarda nada a medias', async () => {
    const producto = await nuevaCalidad();
    await ingresar(producto, linea(-2.1, 0, 1)).expect(400);
    await ingresar(producto, linea(-2, 0, 0)).expect(400);
    await ingresar(producto, linea(1, 0.5, 1), linea(1.5, -0.5, 1)).expect(400);
    await admin
      .post('/api/inventario/ingresos')
      .send({ ...producto, proveedorId, lineas: [linea(-2, 0, 1)] })
      .expect(400);
    await admin
      .post('/api/inventario/ingresos')
      .send({
        ...producto,
        proveedorId: '00000000-0000-4000-8000-000000000000',
        documento: 'F001-2',
        lineas: [linea(-2, 0, 1)],
      })
      .expect(400);
    expect(await lunas(producto)).toEqual([]);
  });

  it('una salida descuenta al costo promedio, y sin stock responde 409', async () => {
    const producto = await nuevaCalidad();
    await ingresar(producto, linea(-1, 0, 3, 12.5)).expect(201);
    const [{ id }] = await lunas(producto);
    const retirar = (cantidad: number, motivo = 'Se rompió al biselar') =>
      admin
        .post(`/api/inventario/lunas/${id}/salidas`)
        .send({ tipo: 'ROTURA', cantidad, motivo });
    await retirar(1, '').expect(400);
    const { body } = await retirar(2).expect(201);
    expect(body.stockActual).toBe(1);
    const rechazo = await retirar(2).expect(409);
    expect(rechazo.body.message).toContain('hay 1 y se necesitan 2');

    const { body: kardex } = await admin
      .get('/api/inventario/movimientos')
      .query({ lunaVarianteId: id })
      .expect(200);
    expect(kardex.total).toBe(2);
    expect(kardex.registros[0]).toMatchObject({
      tipo: 'ROTURA',
      cantidad: -2,
      saldo: 1,
      costoUnitario: '12.5',
      motivo: 'Se rompió al biselar',
    });
  });

  it('con salidas simultáneas nunca queda stock negativo (RNF-06)', async () => {
    const producto = await nuevaCalidad();
    await ingresar(producto, linea(0, 0, 5)).expect(201);
    const [{ id }] = await lunas(producto);
    const respuestas = await Promise.all(
      Array.from({ length: 8 }, () =>
        admin
          .post(`/api/inventario/lunas/${id}/salidas`)
          .send({ tipo: 'MERMA', cantidad: 1, motivo: 'Rayada' }),
      ),
    );
    const estados = respuestas.map((r) => r.status).sort((a, b) => a - b);
    expect(estados).toEqual([201, 201, 201, 201, 201, 409, 409, 409]);
    const saldos = await prisma.movimientoInventario.findMany({
      where: { lunaVarianteId: id },
      orderBy: { numero: 'asc' },
      select: { saldo: true },
    });
    expect(saldos.map((m) => m.saldo)).toEqual([5, 4, 3, 2, 1, 0]);
  });

  it('la base de datos impide tocar el stock o el kardex por fuera', async () => {
    const producto = await nuevaCalidad();
    await ingresar(producto, linea(0, 0, 5)).expect(201);
    const [{ id }] = await lunas(producto);
    const conStock = (stockActual: number) =>
      prisma.transaccionSistema((tx) =>
        tx.lunaVariante.update({ where: { id }, data: { stockActual } }),
      );
    await expect(conStock(9)).rejects.toThrow(/no coincide con su kardex/);
    await expect(conStock(-1)).rejects.toThrow(/stock_no_negativo/);
    await expect(
      prisma.transaccionSistema((tx) =>
        tx.movimientoInventario.deleteMany({ where: { lunaVarianteId: id } }),
      ),
    ).rejects.toThrow(/kardex no se puede/);
  });

  it('avisa cuando una medida llega a su mínimo', async () => {
    const producto = await nuevaCalidad();
    await ingresar(producto, linea(-1, 0, 3), linea(-1.25, 0, 2)).expect(201);
    const { body } = await admin
      .post('/api/inventario/minimos')
      .send({
        ...producto,
        esferaDesde: -1,
        esferaHasta: -1.5,
        cilindroDesde: 0,
        cilindroHasta: 0,
        stockMinimo: 2,
      })
      .expect(201);
    expect(body.medidas).toBe(3);

    const alertas = await admin.get('/api/inventario/alertas').expect(200);
    const ids = new Set((await lunas(producto)).map((l) => l.id));
    expect(
      alertas.body
        .filter((a: { id: string }) => ids.has(a.id))
        .map((a: { esfera: string; stockActual: number }) => [
          a.esfera,
          a.stockActual,
        ]),
    ).toEqual([
      ['-1.5', 0],
      ['-1.25', 2],
    ]);

    // El resumen cuenta lo mismo, y lo ve también el vendedor.
    const vendedor = await sesionDe(app, 'VENDEDOR');
    const resumen = await vendedor.http
      .get('/api/inventario/resumen')
      .expect(200);
    const deCalidad = (calidadId: string) =>
      resumen.body.filter(
        (r: { calidadId: string }) => r.calidadId === calidadId,
      );
    expect(deCalidad(producto.calidadId)).toEqual([
      expect.objectContaining({
        tipoVision: 'MONOFOCAL',
        unidades: 5,
        agotadas: 1,
        porReponer: 2,
      }),
    ]);
    expect(JSON.stringify(resumen.body)).not.toMatch(/costo|valor/i);
  });

  it('el resumen incluye una calidad que aún no tiene lunas', async () => {
    const { calidadId } = await nuevaCalidad();
    const { body } = await admin.get('/api/inventario/resumen').expect(200);
    expect(
      body.find((r: { calidadId: string }) => r.calidadId === calidadId),
    ).toMatchObject({ unidades: 0, agotadas: 0, porReponer: 0 });
  });

  it('el vendedor consulta si hay lunas para la receta, sin ver costos ni registrar', async () => {
    const producto = await nuevaCalidad();
    await ingresar(producto, linea(-2, -0.5, 1), linea(-1, 0, 1)).expect(201);
    const { http } = await sesionDe(app, 'VENDEDOR');
    const consultar = async (receta: object) => {
      const { body } = await http
        .get('/api/inventario/disponibilidad')
        .query(receta)
        .expect(200);
      return body.calidades.find(
        (c: { calidad: { id: string } }) => c.calidad.id === producto.calidadId,
      );
    };
    // OD escrito con cilindro positivo.
    expect(
      await consultar({ odEsfera: -2.5, odCilindro: 0.5, oiEsfera: -1 }),
    ).toMatchObject({ stockOd: 1, stockOi: 1, enStock: true });
    // La misma medida en ambos ojos necesita dos unidades.
    expect(await consultar({ odEsfera: -1, oiEsfera: -1 })).toMatchObject({
      stockOd: 1,
      stockOi: 1,
      enStock: false,
    });
    await http.get('/api/inventario/disponibilidad').expect(400);

    const [{ id }] = await lunas(producto);
    const { body: luna } = await http
      .get(`/api/inventario/lunas/${id}`)
      .expect(200);
    expect(luna).not.toHaveProperty('costoPromedio');
    const { body: kardex } = await http
      .get('/api/inventario/movimientos')
      .query({ lunaVarianteId: id })
      .expect(200);
    expect(kardex.registros[0]).not.toHaveProperty('costoUnitario');

    await http.get('/api/inventario/valorizacion').expect(403);
    await http.get('/api/inventario/conteos').expect(403);
    await http.post('/api/inventario/ingresos').send({}).expect(403);
    await http.post(`/api/inventario/lunas/${id}/salidas`).send({}).expect(403);
  });

  it('el optometrista agrega y cuenta lunas propias, sin ver costos ni registrar salidas', async () => {
    const producto = await nuevaCalidad();
    await ingresar(producto, linea(-1, 0, 2, 12)).expect(201);
    const { http } = await sesionDe(app, 'OPTOMETRISTA');
    const agregar = (datos: object) =>
      http.post('/api/inventario/ingresos').send({ ...producto, ...datos });
    const sinCosto = [{ esfera: -1, cilindro: 0, cantidad: 3 }];

    await agregar({ fabricacionPropia: true, lineas: sinCosto }).expect(201);
    const [luna] = await lunas(producto);
    expect(luna.stockActual).toBe(5);
    const { body: kardex } = await admin
      .get('/api/inventario/movimientos')
      .query({ lunaVarianteId: luna.id })
      .expect(200);
    // Sin costo propio entra al promedio, que no cambia.
    expect(kardex.registros[0]).toMatchObject({
      motivo: 'Fabricación propia',
      costoUnitario: '12',
      saldo: 5,
    });

    await agregar({ lineas: [linea(-1, 0, 1)] }).expect(403);
    await agregar({
      proveedorId,
      documento: 'F001-9',
      lineas: [linea(-1, 0, 1)],
    }).expect(403);
    const { body: detalle } = await http
      .get(`/api/inventario/lunas/${luna.id}`)
      .expect(200);
    expect(detalle).not.toHaveProperty('costoPromedio');
    await http
      .post(`/api/inventario/lunas/${luna.id}/salidas`)
      .send({ tipo: 'ROTURA', cantidad: 1, motivo: 'Se rompió' })
      .expect(403);
    await http.get('/api/inventario/valorizacion').expect(403);
    await http.post('/api/inventario/calidades').send({}).expect(403);

    const { body: conteo } = await http
      .post('/api/inventario/conteos')
      .send(producto)
      .expect(201);
    await http
      .put(`/api/inventario/conteos/${conteo.id}/lineas`)
      .send({ lineas: [{ esfera: -1, cilindro: 0, contado: 4 }] })
      .expect(200);
    await http.post(`/api/inventario/conteos/${conteo.id}/aplicar`).expect(201);
    expect((await lunas(producto))[0].stockActual).toBe(4);
  });

  it('una compra a proveedor sigue pidiendo su costo', async () => {
    const producto = await nuevaCalidad();
    await ingresar(producto, { esfera: 0, cilindro: 0, cantidad: 1 }).expect(
      400,
    );
  });

  it('cada sede ve solo su stock', async () => {
    const producto = await nuevaCalidad();
    await ingresar(producto, linea(0, 0, 5)).expect(201);
    const [{ id }] = await lunas(producto);
    const { http, usuario } = await sesionDe(app, 'ADMINISTRADOR');
    const { body: otra } = await admin
      .post('/api/sedes')
      .send({ nombre: 'Otra sede' })
      .expect(201);
    expect(otra.id).not.toBe(sedeId);
    await admin
      .patch(`/api/usuarios/${usuario.id}`)
      .send({ sedeId: otra.id })
      .expect(200);
    const { body } = await http
      .get('/api/inventario/matriz')
      .query(producto)
      .expect(200);
    expect(body.lunas).toEqual([]);
    await http.get(`/api/inventario/lunas/${id}`).expect(404);
    await http
      .post(`/api/inventario/lunas/${id}/salidas`)
      .send({ tipo: 'MERMA', cantidad: 1, motivo: 'Rayada' })
      .expect(404);
  });

  it('una calidad inactiva no recibe ingresos', async () => {
    const producto = await nuevaCalidad();
    await admin
      .patch(`/api/inventario/calidades/${producto.calidadId}`)
      .send({ activa: false })
      .expect(200);
    await ingresar(producto, linea(0, 0, 1)).expect(400);
  });

  describe('inventario físico', () => {
    const guardar = (id: string, lineas: object[]) =>
      admin.put(`/api/inventario/conteos/${id}/lineas`).send({ lineas });

    it('ajusta solo las diferencias, respetando las salidas hechas entretanto', async () => {
      const producto = await nuevaCalidad();
      await ingresar(
        producto,
        linea(-1, 0, 10),
        linea(-2, 0, 4),
        linea(-3, 0, 6),
      ).expect(201);
      const { body: conteo } = await admin
        .post('/api/inventario/conteos')
        .send(producto)
        .expect(201);
      await admin.post('/api/inventario/conteos').send(producto).expect(409);

      const contadas = [
        { esfera: -1, cilindro: 0, contado: 8 }, // faltan 2
        { esfera: -2, cilindro: 0, contado: 4 }, // cuadra
        { esfera: -4, cilindro: 0, contado: 1 }, // no estaba en el sistema
      ];
      const { body: guardado } = await guardar(conteo.id, contadas).expect(200);
      expect(guardado.sinContar).toMatchObject([
        { esfera: '-3', stockActual: 6 },
      ]);

      // Se vende una después de contarla, y se vuelve a guardar lo mismo.
      const de = async (esfera: string) =>
        (await lunas(producto)).find((l) => l.esfera === esfera)!;
      await admin
        .post(`/api/inventario/lunas/${(await de('-1')).id}/salidas`)
        .send({ tipo: 'MERMA', cantidad: 1, motivo: 'Rayada' })
        .expect(201);
      await guardar(conteo.id, contadas).expect(200);

      const { body: aplicado } = await admin
        .post(`/api/inventario/conteos/${conteo.id}/aplicar`)
        .expect(201);
      expect(aplicado).toMatchObject({
        estado: 'APLICADO',
        cerradoPor: { nombre: 'Prueba ADMINISTRADOR' },
      });
      expect((await de('-1')).stockActual).toBe(7);
      expect((await de('-2')).stockActual).toBe(4);
      expect((await de('-3')).stockActual).toBe(6);
      expect((await de('-4')).stockActual).toBe(1);

      const { body: ajustes } = await admin
        .get('/api/inventario/movimientos')
        .query({ calidadId: producto.calidadId, tipo: 'AJUSTE' })
        .expect(200);
      expect(ajustes.total).toBe(2);

      await guardar(conteo.id, contadas).expect(409);
      await admin
        .post(`/api/inventario/conteos/${conteo.id}/aplicar`)
        .expect(409);
    });

    it('anularlo no cambia el stock, y uno vacío no se puede aplicar', async () => {
      const producto = await nuevaCalidad();
      await ingresar(producto, linea(0, 0, 5)).expect(201);
      const { body: conteo } = await admin
        .post('/api/inventario/conteos')
        .send(producto)
        .expect(201);
      const ruta = `/api/inventario/conteos/${conteo.id}`;
      await admin.post(`${ruta}/aplicar`).expect(400);
      await guardar(conteo.id, [{ esfera: 0, cilindro: 0, contado: 1 }]);
      const { body: borrado } = await guardar(conteo.id, [
        { esfera: 0, cilindro: 0, contado: null },
      ]).expect(200);
      expect(borrado.lineas).toEqual([]);
      await admin.post(`${ruta}/anular`).expect(201);
      expect((await lunas(producto))[0].stockActual).toBe(5);
    });
  });
});

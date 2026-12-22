import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { crearApp, sesionDe } from './utilidades.js';

type Http = Awaited<ReturnType<typeof sesionDe>>['http'];

describe('Compras (e2e)', () => {
  let app: INestApplication<App>;
  let admin: Http;
  let proveedorId: string;
  let sedeId: string;
  let numero = 0;

  const proveedor = {
    ruc: '20100070970',
    razonSocial: 'Lunas del Perú',
    tipo: 'DISTRIBUIDOR',
  };

  beforeAll(async () => {
    app = await crearApp();
    const sesion = await sesionDe(app, 'ADMINISTRADOR');
    admin = sesion.http;
    sedeId = sesion.usuario.sedeId;
    const { body } = await admin
      .post('/api/proveedores')
      .send(proveedor)
      .expect(201);
    proveedorId = body.id;
  });
  afterAll(() => app.close());

  async function nuevaCalidad() {
    const { body } = await admin
      .post('/api/inventario/calidades')
      .send({ nombre: `Compra ${Date.now()}-${numero++}` })
      .expect(201);
    return { calidadId: body.id as string, tipoVision: 'MONOFOCAL' };
  }

  async function nuevaOrden(producto: object, ...lineas: object[]) {
    const { body } = await admin
      .post('/api/compras')
      .send({ proveedorId, fechaEsperada: '2027-01-15' })
      .expect(201);
    const { body: orden } = await admin
      .put(`/api/compras/${body.id}/lunas`)
      .send({ ...producto, lineas })
      .expect(200);
    return orden;
  }

  const linea = (esfera: number, cantidad: number, costoUnitario = 10) => ({
    esfera,
    cilindro: 0,
    cantidad,
    costoUnitario,
  });

  async function stock(producto: object) {
    const { body } = await admin
      .get('/api/inventario/matriz')
      .query(producto)
      .expect(200);
    return Object.fromEntries(
      body.lunas.map((l: { esfera: string; stockActual: number }) => [
        l.esfera,
        l.stockActual,
      ]),
    );
  }

  it('pide, recibe por partes y cada entrega entra al kardex', async () => {
    const producto = await nuevaCalidad();
    const orden = await nuevaOrden(producto, linea(-1, 10), linea(-2, 4));
    const ruta = `/api/compras/${orden.id}`;
    expect(orden).toMatchObject({
      estado: 'BORRADOR',
      unidades: 14,
      recibidas: 0,
      total: '140.00',
    });
    const [uno, dos] = orden.lineas as { id: string }[];
    const entregar = (documento: string, ...lineas: object[]) =>
      admin.post(`${ruta}/recepciones`).send({ documento, lineas });
    const de = ({ id }: { id: string }, cantidad: number, costo = 10) => ({
      lineaId: id,
      cantidad,
      costoUnitario: costo,
    });

    await entregar('F001-1', de(uno, 1)).expect(409); // aún no se pide
    await admin.post(`${ruta}/pedir`).expect(201);
    expect(await stock(producto)).toEqual({ '-1': 0, '-2': 0 });

    const { body: parcial } = await entregar('F001-1', de(uno, 6, 12)).expect(
      201,
    );
    expect(parcial).toMatchObject({ estado: 'PARCIAL', recibidas: 6 });
    expect(await stock(producto)).toEqual({ '-1': 6, '-2': 0 });

    const exceso = await entregar('F001-2', de(uno, 5)).expect(400);
    expect(exceso.body.message).toContain('faltan 4 y escribiste 5');
    await entregar('', de(uno, 1)).expect(400);
    await entregar('F001-2', de(uno, 1), de(uno, 1)).expect(400);

    const { body: completa } = await entregar(
      'F001-2',
      de(uno, 4),
      de(dos, 4),
    ).expect(201);
    expect(completa).toMatchObject({ estado: 'RECIBIDA', recibidas: 14 });
    expect(completa.recepciones).toMatchObject([
      { documento: 'F001-2', unidades: 8, total: '80.00' },
      { documento: 'F001-1', unidades: 6, total: '72.00' },
    ]);
    expect(await stock(producto)).toEqual({ '-1': 10, '-2': 4 });
    await entregar('F001-3', de(dos, 1)).expect(409);

    const { body: kardex } = await admin
      .get('/api/inventario/movimientos')
      .query({ calidadId: producto.calidadId })
      .expect(200);
    expect(kardex.total).toBe(3);
    expect(kardex.registros[0]).toMatchObject({
      tipo: 'INGRESO',
      documento: 'F001-2',
      motivo: `Orden de compra ${orden.numero}`,
      proveedor: { razonSocial: 'Lunas del Perú' },
    });
  });

  it('dos recepciones simultáneas no reciben más de lo pedido', async () => {
    const producto = await nuevaCalidad();
    const orden = await nuevaOrden(producto, linea(0, 5));
    await admin.post(`/api/compras/${orden.id}/pedir`).expect(201);
    const respuestas = await Promise.all(
      ['G1', 'G2', 'G3'].map((documento) =>
        admin.post(`/api/compras/${orden.id}/recepciones`).send({
          documento,
          lineas: [
            { lineaId: orden.lineas[0].id, cantidad: 3, costoUnitario: 1 },
          ],
        }),
      ),
    );
    expect(respuestas.map((r) => r.status).sort((a, b) => a - b)).toEqual([
      201, 400, 400,
    ]);
    expect(await stock(producto)).toEqual({ '0': 3 });
  });

  it('volver a escribir una calidad reemplaza sus cantidades y no toca las otras', async () => {
    const a = await nuevaCalidad();
    const b = await nuevaCalidad();
    const { id } = await nuevaOrden(a, linea(-1, 10), linea(-2, 4));
    const poner = (producto: object, ...lineas: object[]) =>
      admin.put(`/api/compras/${id}/lunas`).send({ ...producto, lineas });
    await poner(b, linea(1, 3)).expect(200);
    const { body } = await poner(a, linea(-1, 2)).expect(200);
    expect(body.unidades).toBe(5);
    const { body: sinA } = await poner(a).expect(200);
    expect(sinA.unidades).toBe(3);
    await poner(b).expect(200);
    await admin.post(`/api/compras/${id}/pedir`).expect(400); // vacía
  });

  it('se anula si no llegó nada y se cierra si llegó una parte', async () => {
    const producto = await nuevaCalidad();
    const cerrar = (id: string, motivo = 'El proveedor no tiene stock') =>
      admin.post(`/api/compras/${id}/cerrar`).send({ motivo });
    const anulada = await nuevaOrden(producto, linea(0, 5));
    await cerrar(anulada.id, '').expect(400);
    expect((await cerrar(anulada.id).expect(201)).body.estado).toBe('ANULADA');
    await cerrar(anulada.id).expect(409);

    const parcial = await nuevaOrden(producto, linea(0, 5));
    await admin.post(`/api/compras/${parcial.id}/pedir`).expect(201);
    await admin
      .post(`/api/compras/${parcial.id}/recepciones`)
      .send({
        documento: 'G1',
        lineas: [
          { lineaId: parcial.lineas[0].id, cantidad: 2, costoUnitario: 1 },
        ],
      })
      .expect(201);
    expect((await cerrar(parcial.id).expect(201)).body).toMatchObject({
      estado: 'CERRADA',
      motivoCierre: 'El proveedor no tiene stock',
      cerradaPor: { nombre: 'Prueba ADMINISTRADOR' },
    });
  });

  it('compra monturas y artículos por lote junto con las lunas', async () => {
    const crear = (modelo: string, porLote: boolean) =>
      app.get(PrismaService).transaccionSistema((tx) =>
        tx.articulo.create({
          data: {
            sedeId,
            tipo: porLote ? 'LENTE_CONTACTO' : 'MONTURA',
            marca: 'Vúlcano',
            modelo,
            codigoBarras: `${modelo}-${Date.now()}`,
            porLote,
            stockMinimo: porLote ? 5 : 0,
            precio: 100,
          },
        }),
      );
    const montura = await crear('V100', false);
    const lente = await crear('Aqua', true);

    const buscar = async (texto: string) =>
      (
        await admin
          .get('/api/compras/articulos')
          .query({ buscar: texto })
          .expect(200)
      ).body.map((a: { id: string }) => a.id);
    expect(await buscar('vulcano v100')).toEqual([montura.id]);
    expect(await buscar('')).toEqual([lente.id]); // en su mínimo

    const orden = await nuevaOrden(await nuevaCalidad(), linea(0, 1));
    const ruta = `/api/compras/${orden.id}`;
    const poner = (...lineas: [string, number][]) =>
      admin.put(`${ruta}/articulos`).send({
        lineas: lineas.map(([articuloId, cantidad]) => ({
          articuloId,
          cantidad,
          costoUnitario: 40,
        })),
      });
    await poner([montura.id, 9], [lente.id, 3]).expect(200);
    await poner([montura.id, 1], [montura.id, 1]).expect(400);
    const { body } = await poner([montura.id, 2]).expect(200);
    expect(body.unidades).toBe(6);
    const pdf = await admin.get(`${ruta}/pdf`).expect(200);
    expect(pdf.headers['content-type']).toBe('application/pdf');
    await admin.post(`${ruta}/pedir`).expect(201);

    const recibir = (lote?: object) =>
      admin.post(`${ruta}/recepciones`).send({
        documento: 'F9-1',
        lineas: body.lineas.map((l: any) => ({
          lineaId: l.id,
          cantidad: l.cantidad,
          costoUnitario: 41.5,
          ...(l.articulo?.porLote && { lote }),
        })),
      });
    const sinLote = await recibir().expect(400);
    expect(sinLote.body.message).toContain('se lleva por lote');
    const { body: recibida } = await recibir({
      codigo: 'L-77',
      vence: '2028-06-30',
    }).expect(201);
    expect(recibida.estado).toBe('RECIBIDA');
    const guardados = await app.get(PrismaService).articulo.findMany({
      where: { id: { in: [montura.id, lente.id] } },
      include: { lotes: true },
      orderBy: { modelo: 'desc' },
    });
    expect(guardados).toMatchObject([
      { stock: 2, lotes: [] },
      { stock: 3, lotes: [{ codigo: 'L-77', stock: 3 }] },
    ]);
    expect(Number(guardados[0].costoPromedio)).toBe(41.5);
  });

  it('sugiere reponer lo que está en su mínimo, sin repetir lo ya pedido', async () => {
    const producto = await nuevaCalidad();
    await admin
      .post('/api/inventario/minimos')
      .send({
        ...producto,
        esferaDesde: 0,
        esferaHasta: 0.25,
        cilindroDesde: 0,
        cilindroHasta: 0,
        stockMinimo: 3,
      })
      .expect(201);
    const sugeridas = async () => {
      const { body } = await admin
        .get('/api/compras/sugerencias')
        .query(producto)
        .expect(200);
      return body
        .map((l: { esfera: string; cantidad: number }) => [
          l.esfera,
          l.cantidad,
        ])
        .sort();
    };
    expect(await sugeridas()).toEqual([
      ['0', 6],
      ['0.25', 6],
    ]);
    const orden = await nuevaOrden(producto, linea(0, 6), linea(0.25, 1));
    await admin.post(`/api/compras/${orden.id}/pedir`).expect(201);
    expect(await sugeridas()).toEqual([['0.25', 5]]);
  });

  it('a un proveedor inactivo no se le compra', async () => {
    const { body } = await admin
      .post('/api/proveedores')
      .send({ ...proveedor, ruc: '20100047218', email: 'ventas@lab.pe' })
      .expect(201);
    await admin
      .put(`/api/proveedores/${body.id}`)
      .send({ ...proveedor, ruc: '20100047218', activo: false })
      .expect(200);
    const rechazo = await admin
      .post('/api/compras')
      .send({ proveedorId: body.id })
      .expect(400);
    expect(rechazo.body.message).toContain('está inactivo');
    await admin
      .put(`/api/proveedores/${body.id}`)
      .send({ ...proveedor, activo: true }) // RUC de otro
      .expect(409);
  });

  it('solo el administrador ve las compras', async () => {
    const { http } = await sesionDe(app, 'VENDEDOR');
    await http.get('/api/compras').expect(403);
    await http.get('/api/proveedores').expect(403);
    await http.post('/api/compras').send({}).expect(403);
  });
});

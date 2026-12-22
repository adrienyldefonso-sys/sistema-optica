import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import { EmisorSunat } from '../src/facturacion/emisor-sunat.js';
import { EnviosService } from '../src/facturacion/envios.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { crearApp, sesionDe } from './utilidades.js';
import { crearVenta, devolver } from './ventas-de-prueba.js';

type Sesion = Awaited<ReturnType<typeof sesionDe>>;

describe('Facturación electrónica en modo de prueba (e2e)', () => {
  let app: INestApplication<App>;
  let admin: Sesion;
  let vendedor: Sesion;

  const fiscales = {
    ruc: '20131312955',
    razonSocial: 'Óptica de prueba S.A.C.',
    direccion: 'Av. San Martín 100',
    ubigeo: '150132',
  };
  const dni = { documento: '1', numero: '45678912', nombre: 'Rosa Quispe' };

  beforeAll(async () => {
    app = await crearApp();
    admin = await sesionDe(app, 'ADMINISTRADOR');
    vendedor = await sesionDe(app, 'VENDEDOR');
  });
  afterAll(() => app.close());
  afterEach(() => vi.restoreAllMocks());

  const vender = (...precios: number[]) =>
    crearVenta(app, {
      sedeId: vendedor.usuario.sedeId,
      vendedorId: vendedor.usuario.id,
      lineas: precios.map((precio, i) => ({
        descripcion: `Producto ${i + 1}`,
        precio,
      })),
    });
  const boleta = (ventaId: string, cliente: object = { documento: '0' }) =>
    vendedor.http
      .post('/api/comprobantes')
      .send({ tipo: 'BOLETA', ventaId, cliente });
  const nota = (id: string, anular = false) =>
    vendedor.http.post(`/api/comprobantes/${id}/notas`).send({ anular });
  const ver = async (id: string) =>
    (await vendedor.http.get(`/api/comprobantes/${id}`).expect(200)).body;

  it('no emite sin los datos fiscales, que solo pone el administrador', async () => {
    const { id } = await vender(100);
    const falta = await boleta(id).expect(400);
    expect(falta.body.message).toContain('Faltan los datos fiscales');
    const ruta = '/api/comprobantes/datos-fiscales';
    await vendedor.http.put(ruta).send(fiscales).expect(403);
    await admin.http
      .put(ruta)
      .send({ ...fiscales, ruc: '20131312954' })
      .expect(400);
    const { body } = await admin.http.put(ruta).send(fiscales).expect(200);
    expect(body).toMatchObject({ modo: 'PRUEBA', datos: fiscales });
  });

  it('emite una boleta con el IGV separado y su PDF', async () => {
    const { id } = await vender(100, 18);
    const { body: previa } = await vendedor.http
      .get('/api/comprobantes/preparar')
      .query({ ventaId: id })
      .expect(200);
    expect(previa).toMatchObject({
      total: '118.00',
      igv: '18.00',
      comprobanteId: null,
      exigeDocumento: false,
    });
    const { body } = await boleta(id).expect(201);
    expect(body).toMatchObject({
      modo: 'PRUEBA',
      serie: 'B001',
      estado: 'ACEPTADO',
      clienteNombre: 'Clientes varios',
      gravada: '100',
      igv: '18',
      total: '118',
      emisor: { ruc: fiscales.ruc },
    });
    expect(body.lineas).toHaveLength(2);
    const pdf = await vendedor.http
      .get(`/api/comprobantes/${body.id}/pdf`)
      .expect(200);
    expect(pdf.headers['content-type']).toBe('application/pdf');

    const { body: siguiente } = await boleta((await vender(10)).id).expect(201);
    expect(siguiente.numero).toBe(body.numero + 1);
    const { body: hallados } = await vendedor.http
      .get('/api/comprobantes')
      .query({ buscar: `b001-${body.numero}` })
      .expect(200);
    expect(hallados.registros.map((c: { id: string }) => c.id)).toEqual([
      body.id,
    ]);
  });

  it('una venta lleva un solo comprobante, aunque se pida dos veces a la vez', async () => {
    const { id } = await vender(50);
    const respuestas = await Promise.all([boleta(id), boleta(id), boleta(id)]);
    expect(respuestas.map((r) => r.status).sort((a, b) => a - b)).toEqual([
      201, 409, 409,
    ]);
  });

  it('numera sin repetir ni saltar con emisiones simultáneas', async () => {
    const ventas = await Promise.all([1, 2, 3, 4, 5].map((p) => vender(p)));
    const numeros = (
      await Promise.all(ventas.map((v) => boleta(v.id).expect(201)))
    )
      .map((r) => r.body.numero as number)
      .sort((a, b) => a - b);
    expect(numeros).toEqual(numeros.map((_, i) => numeros[0] + i));
  });

  it('pide el documento del cliente cuando corresponde', async () => {
    const { id } = await vender(700.5);
    const rechazo = await boleta(id).expect(400);
    expect(rechazo.body.message).toContain('más de S/ 700');
    await boleta(id, { ...dni, numero: '123' }).expect(400);
    const { body } = await boleta(id, dni).expect(201);
    expect(body).toMatchObject({
      clienteTipo: '1',
      clienteNombre: 'Rosa Quispe',
    });

    const factura = (cliente: object, ventaId: string) =>
      vendedor.http
        .post('/api/comprobantes')
        .send({ tipo: 'FACTURA', ventaId, cliente });
    const empresa = {
      numero: '20100070970',
      nombre: 'Empresa S.A.',
      direccion: 'Av. Lima 123',
    };
    const otra = await vender(100);
    await factura({ ...empresa, numero: '45678912' }, otra.id).expect(400);
    await factura({ ...empresa, direccion: '' }, otra.id).expect(400);
    const { body: emitida } = await factura(empresa, otra.id).expect(201);
    expect(emitida).toMatchObject({ serie: 'F001', clienteTipo: '6' });
  });

  it('una devolución se declara con una nota de crédito por lo devuelto', async () => {
    const venta = await vender(100, 60);
    const { body: original } = await boleta(venta.id).expect(201);
    await nota(original.id).expect(409); // nada devuelto
    await devolver(app, vendedor.usuario.id, venta.lineas[1], { importe: 60 });
    expect(Number((await ver(original.id)).porAcreditar)).toBe(60);

    const porEmitir = async () =>
      (await vendedor.http.get('/api/comprobantes/por-emitir').expect(200)).body
        .devoluciones;
    expect(await porEmitir()).toContainEqual(
      expect.objectContaining({ id: original.id, importe: '60.00' }),
    );
    const { body } = await nota(original.id).expect(201);
    expect(body).toMatchObject({
      tipo: 'NOTA_CREDITO_BOLETA',
      serie: 'BC01',
      motivo: 'DEVOLUCION_PARCIAL',
      total: '60',
      modifica: { id: original.id },
    });
    expect(body.lineas[0].descripcion).toBe('Devolución: 1 Producto 2');
    await nota(original.id).expect(409); // ya está cubierta
    await nota(body.id, true).expect(400); // nota de una nota
    expect(await porEmitir()).not.toContainEqual(
      expect.objectContaining({ id: original.id }),
    );

    // Anular lo que queda permite emitir otra vez, con los datos corregidos.
    await boleta(venta.id).expect(409);
    const { body: resto } = await nota(original.id, true).expect(201);
    expect(resto).toMatchObject({ motivo: 'ANULACION', total: '100' });
    expect((await ver(original.id)).anulado).toBe(true);
    const { body: nueva } = await boleta(venta.id, dni).expect(201);
    expect(nueva.total).toBe('100');
  });

  it('si no hay respuesta queda pendiente y se reintenta con el mismo número', async () => {
    const enviar = vi
      .spyOn(app.get(EmisorSunat), 'enviar')
      .mockRejectedValue(new Error('timeout'));
    const venta = await vender(80);
    const { body } = await boleta(venta.id).expect(201);
    expect(body).toMatchObject({ estado: 'PENDIENTE', intentos: 1 });
    expect(Date.parse(body.proximoIntento)).toBeGreaterThan(Date.now());
    await nota(body.id, true).expect(409); // aún no aceptada

    const envios = app.get(EnviosService);
    await envios.enviarPendientes(); // todavía no le toca
    expect(enviar).toHaveBeenCalledTimes(1);

    await app.get(PrismaService).transaccionSistema((tx) =>
      tx.comprobante.update({
        where: { id: body.id },
        data: { proximoIntento: new Date(0) },
      }),
    );
    enviar.mockResolvedValue({ aceptado: true, mensaje: 'Conforme' });
    // Dos procesos a la vez: solo uno lo envía.
    await Promise.all([envios.enviarPendientes(), envios.enviarPendientes()]);
    expect(enviar).toHaveBeenCalledTimes(2);
    expect(await ver(body.id)).toMatchObject({
      estado: 'ACEPTADO',
      numero: body.numero,
      intentos: 2,
      proximoIntento: null,
    });
    await vendedor.http
      .post(`/api/comprobantes/${body.id}/reintentar`)
      .expect(409);
  });

  it('un comprobante rechazado no cuenta: la venta puede llevar otro', async () => {
    vi.spyOn(app.get(EmisorSunat), 'enviar').mockResolvedValueOnce({
      aceptado: false,
      mensaje: 'El DNI no existe',
    });
    const venta = await vender(80);
    const { body } = await boleta(venta.id, dni).expect(201);
    expect(body).toMatchObject({
      estado: 'RECHAZADO',
      mensaje: 'El DNI no existe',
    });
    const { body: otra } = await boleta(venta.id).expect(201);
    expect(otra.numero).toBe(body.numero + 1);
  });

  it('lo emitido no se puede modificar ni borrar', async () => {
    const { body } = await boleta((await vender(20)).id).expect(201);
    const prisma = app.get(PrismaService);
    await expect(
      prisma.transaccionSistema((tx) =>
        tx.comprobante.update({
          where: { id: body.id },
          data: { clienteNombre: 'Otro' },
        }),
      ),
    ).rejects.toThrow(/no se puede modificar/);
    await expect(
      prisma.transaccionSistema((tx) =>
        tx.comprobante.delete({ where: { id: body.id } }),
      ),
    ).rejects.toThrow(/no se puede modificar/);
  });

  it('el optometrista no ve los comprobantes', async () => {
    const { http } = await sesionDe(app, 'OPTOMETRISTA');
    await http.get('/api/comprobantes').expect(403);
    await http.post('/api/comprobantes').send({}).expect(403);
  });
});

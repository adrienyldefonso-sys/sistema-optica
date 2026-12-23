import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import { hoyEnLima } from '../src/comun/fechas.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { crearApp, datosPaciente, sesionDe } from './utilidades.js';

type Http = Awaited<ReturnType<typeof sesionDe>>['http'];

const masDias = (dias: number) => {
  const fecha = new Date(`${hoyEnLima()}T00:00:00Z`);
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
};

describe('Artículos, ventas, caja y órdenes (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let admin: Http;
  let vendedor: Http;
  let optometrista: Http;
  let pacienteId: string;
  let numero = 0;

  beforeAll(async () => {
    app = await crearApp();
    prisma = app.get(PrismaService);
    admin = (await sesionDe(app, 'ADMINISTRADOR')).http;
    vendedor = (await sesionDe(app, 'VENDEDOR')).http;
    optometrista = (await sesionDe(app, 'OPTOMETRISTA')).http;
    const { body } = await vendedor
      .post('/api/pacientes')
      .send(datosPaciente())
      .expect(201);
    pacienteId = body.id;
    await vendedor.post('/api/caja/abrir').send({ montoInicial: 100 });
  });
  afterAll(() => app.close());

  const abrirCaja = () =>
    vendedor.post('/api/caja/abrir').send({ montoInicial: 100 });

  async function nuevoArticulo(stock: number, cambios: object = {}) {
    const { body } = await admin
      .post('/api/articulos')
      .send({
        tipo: 'MONTURA',
        marca: 'Marca',
        modelo: `M-${Date.now()}-${numero++}`,
        precio: 150,
        ...cambios,
      })
      .expect(201);
    if (stock > 0) {
      await admin
        .post(`/api/articulos/${body.id}/ingresos`)
        .send({ cantidad: stock, costoUnitario: 60 })
        .expect(201);
    }
    return body as { id: string; codigoBarras: string };
  }
  const stockDe = async (id: string) =>
    (await admin.get(`/api/articulos/${id}`).expect(200)).body.stock as number;

  /** Una calidad con precio de lista de S/ 80 hasta ±4.00/2.00, y su stock. */
  async function nuevaCalidad(
    lineas: { esfera: number; cilindro: number; cantidad: number }[],
  ) {
    const { body } = await admin
      .post('/api/inventario/calidades')
      .send({ nombre: `Calidad venta ${Date.now()}-${numero++}` })
      .expect(201);
    await admin
      .post('/api/precios/lunas')
      .send({
        calidadId: body.id,
        tipoVision: 'MONOFOCAL',
        esferaHasta: 4,
        cilindroHasta: 2,
        precio: 80,
      })
      .expect(201);
    if (lineas.length > 0) {
      await admin
        .post('/api/inventario/ingresos')
        .send({
          calidadId: body.id,
          tipoVision: 'MONOFOCAL',
          lineas: lineas.map((l) => ({ ...l, costoUnitario: 20 })),
        })
        .expect(201);
    }
    return body.id as string;
  }
  async function stockLunas(calidadId: string) {
    const { body } = await admin
      .get('/api/inventario/matriz')
      .query({ calidadId, tipoVision: 'MONOFOCAL' })
      .expect(200);
    return Object.fromEntries(
      (
        body.lunas as {
          esfera: string;
          cilindro: string;
          stockActual: number;
        }[]
      ).map((l) => [
        `${Number(l.esfera)}/${Number(l.cilindro)}`,
        l.stockActual,
      ]),
    );
  }

  const ojo = { esfera: -1, cilindro: -0.5, eje: 90 };
  async function nuevaReceta(cambios: object = {}) {
    const { body } = await optometrista
      .post(`/api/pacientes/${pacienteId}/recetas`)
      .send({
        od: ojo,
        oi: { esfera: -1.25, cilindro: 0 },
        tipoVision: 'MONOFOCAL',
        ...cambios,
      })
      .expect(201);
    return body.id as string;
  }

  const lunas = (calidadId: string, cambios: object = {}) => ({
    calidadId,
    tipoVision: 'MONOFOCAL',
    ojos: ['OD', 'OI'],
    ...cambios,
  });
  const cotizar = (datos: object, http = vendedor) =>
    http.post('/api/ventas').send(datos);
  const confirmar = (id: string, datos: object) =>
    vendedor.post(`/api/ventas/${id}/confirmar`).send(datos);
  const pago = (monto: number, metodo = 'EFECTIVO') => ({ metodo, monto });

  /** Venta confirmada y pagada con montura y dos lunas en stock: S/ 310. */
  async function ventaCompleta(cambios: object = {}) {
    const calidadId = await nuevaCalidad([
      { esfera: -1, cilindro: -0.5, cantidad: 2 },
      { esfera: -1.25, cilindro: 0, cantidad: 2 },
    ]);
    const montura = await nuevoArticulo(3);
    const { body: cotizacion } = await cotizar({
      recetaId: await nuevaReceta(),
      lunas: lunas(calidadId),
      articulos: [{ articuloId: montura.id, cantidad: 1 }],
    }).expect(201);
    const { body: venta } = await confirmar(cotizacion.id, {
      pagos: [pago(310)],
      orden: { fechaPrometida: masDias(3) },
      ...cambios,
    }).expect(200);
    return { venta, calidadId, montura };
  }
  const avanzar = async (ordenId: string, ...estados: string[]) => {
    for (const estado of estados) {
      await vendedor
        .post(`/api/ordenes/${ordenId}/estado`)
        .send({ estado })
        .expect(200);
    }
  };
  const TALLER = ['EN_MONTAJE', 'CONTROL_CALIDAD', 'LISTA'];

  describe('artículos', () => {
    it('asigna un código de barras, mueve el stock por kardex y oculta el costo', async () => {
      const { id, codigoBarras } = await nuevoArticulo(5);
      expect(codigoBarras).toMatch(/^AV\d{6}$/);
      await admin
        .post(`/api/articulos/${id}/salidas`)
        .send({ tipo: 'ROTURA', cantidad: 6, motivo: 'Se cayó' })
        .expect(409);
      await admin
        .post(`/api/articulos/${id}/conteos`)
        .send({ contado: 4 })
        .expect(201);
      expect(await stockDe(id)).toBe(4);

      const { body } = await vendedor
        .get('/api/articulos')
        .query({ buscar: codigoBarras })
        .expect(200);
      expect(body.total).toBe(1);
      expect(body.articulos[0].costoPromedio).toBeUndefined();
      await vendedor
        .post(`/api/articulos/${id}/ingresos`)
        .send({ cantidad: 1, costoUnitario: 1 })
        .expect(403);
      await admin
        .post('/api/articulos')
        .send({
          tipo: 'ACCESORIO',
          marca: 'X',
          modelo: 'Y',
          precio: 1,
          codigoBarras,
        })
        .expect(409);
      const pdf = await vendedor
        .get(`/api/articulos/${id}/etiquetas`)
        .query({ cantidad: 3 })
        .buffer()
        .expect(200);
      expect(
        (pdf.body as Buffer).toString('latin1').match(/\/Type \/Page\b/g),
      ).toHaveLength(3);
    });

    it('vende primero el lote que vence antes y nunca uno vencido', async () => {
      const { id } = await nuevoArticulo(0, {
        tipo: 'LENTE_CONTACTO',
        porLote: true,
        precio: 50,
      });
      const ingresar = (codigo: string, vence: string, cantidad: number) =>
        admin.post(`/api/articulos/${id}/ingresos`).send({
          cantidad,
          costoUnitario: 20,
          lote: { codigo, vence },
        });
      await ingresar('TARDE', masDias(200), 5).expect(201);
      await ingresar('PRONTO', masDias(20), 2).expect(201);
      await ingresar('VENCIDO', masDias(-1), 9).expect(201);
      await ingresar('PRONTO', masDias(21), 1).expect(409);

      const vender = async (cantidad: number) => {
        const { body } = await cotizar({
          articulos: [{ articuloId: id, cantidad }],
        }).expect(201);
        return {
          id: body.id as string,
          respuesta: await confirmar(body.id, {}),
        };
      };
      const venta = await vender(3);
      expect(venta.respuesta.status).toBe(200);
      const lotes = async () =>
        Object.fromEntries(
          (await admin.get(`/api/articulos/${id}`)).body.lotes.map(
            (l: { codigo: string; stock: number }) => [l.codigo, l.stock],
          ),
        );
      expect(await lotes()).toEqual({ TARDE: 4, VENCIDO: 9 });
      expect((await vender(5)).respuesta.status).toBe(409);

      // Al anular, cada unidad vuelve a su lote.
      await vendedor
        .post(`/api/ventas/${venta.id}/anular`)
        .send({ motivo: 'Se equivocó' })
        .expect(200);
      expect(await lotes()).toEqual({ TARDE: 5, PRONTO: 2, VENCIDO: 9 });
      const { body: alertas } = await vendedor.get('/api/articulos/alertas');
      expect(
        alertas.porVencer
          .filter((l: { articulo: { id: string } }) => l.articulo.id === id)
          .map((l: { codigo: string }) => l.codigo),
      ).toEqual(['VENCIDO', 'PRONTO']);
    });

    it('la base rechaza un stock que no viene del kardex', async () => {
      const { id } = await nuevoArticulo(1);
      await expect(
        prisma.transaccionSistema((tx) =>
          tx.articulo.update({ where: { id }, data: { stock: 7 } }),
        ),
      ).rejects.toThrow(/no coincide con su kardex/);
    });
  });

  describe('ventas', () => {
    it('cotiza con precios de lista, sin tocar el stock, y al confirmar descuenta y crea la orden', async () => {
      const calidadId = await nuevaCalidad([
        { esfera: -1, cilindro: -0.5, cantidad: 1 },
        { esfera: -1.25, cilindro: 0, cantidad: 1 },
      ]);
      const montura = await nuevoArticulo(1);
      const recetaId = await nuevaReceta();
      const { body: cotizacion } = await cotizar({
        recetaId,
        lunas: lunas(calidadId, { precioUnitario: 1 }), // el de lista manda
        articulos: [{ articuloId: montura.id, cantidad: 1 }],
        descuento: 31,
      }).expect(201);
      expect(cotizacion).toMatchObject({
        estado: 'COTIZACION',
        subtotal: '310',
        total: '279',
        saldo: '0',
        paciente: { id: pacienteId },
        lunas: [
          { ojo: 'OD', origen: 'STOCK' },
          { ojo: 'OI', origen: 'STOCK' },
        ],
      });
      expect(await stockDe(montura.id)).toBe(1);

      const ruta = `/api/ventas/${cotizacion.id}`;
      await confirmar(cotizacion.id, { pagos: [pago(100)] }).expect(400);
      const orden = { fechaPrometida: masDias(2) };
      await confirmar(cotizacion.id, { orden, pagos: [pago(280)] }).expect(400);
      const { body: venta } = await confirmar(cotizacion.id, {
        orden,
        pagos: [pago(50), pago(50, 'YAPE')],
      }).expect(200);
      expect(venta).toMatchObject({
        estado: 'PENDIENTE_PAGO',
        pagado: '100',
        saldo: '179',
      });
      expect(JSON.stringify(venta)).not.toContain('costo');
      expect(venta.ordenes).toHaveLength(1);
      expect(venta.ordenes[0].codigo).toMatch(
        /^AV-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/,
      );
      expect(await stockDe(montura.id)).toBe(0);
      expect(await stockLunas(calidadId)).toEqual({
        '-1/-0.5': 0,
        '-1.25/0': 0,
      });
      const lineas = await prisma.ventaLinea.findMany({
        where: { ventaId: venta.id },
        orderBy: { posicion: 'asc' },
      });
      expect(lineas.map((l) => Number(l.costoUnitario))).toEqual([20, 20, 60]);

      await confirmar(venta.id, { orden }).expect(409);
      await vendedor.put(ruta).send({ recetaId }).expect(400);

      const { body: deudas } = await vendedor.get('/api/ventas/por-cobrar');
      expect(
        deudas.cuentas.find(
          (c: { paciente: { id: string } }) => c.paciente?.id === pacienteId,
        ),
      ).toMatchObject({ saldo: '179' });
      await vendedor
        .post(`${ruta}/pagos`)
        .send({ pagos: [pago(180)] })
        .expect(400);
      const { body: pagada } = await vendedor
        .post(`${ruta}/pagos`)
        .send({ pagos: [pago(179, 'TARJETA')] })
        .expect(200);
      expect(pagada).toMatchObject({ estado: 'PAGADA', saldo: '0' });
      await optometrista.get(ruta).expect(403);
    });

    it('pide aceptar el laboratorio si no alcanza el stock, y no guarda nada mientras tanto', async () => {
      const calidadId = await nuevaCalidad([
        { esfera: -1, cilindro: -0.5, cantidad: 1 },
      ]);
      // La misma medida en ambos ojos necesita dos unidades y hay una.
      const { body: cotizacion } = await cotizar({
        recetaId: await nuevaReceta({ oi: ojo }),
        lunas: lunas(calidadId),
      }).expect(201);
      expect(cotizacion.lunas).toEqual([
        { ojo: 'OD', origen: 'STOCK' },
        { ojo: 'OI', origen: 'LABORATORIO' },
      ]);
      const orden = { fechaPrometida: masDias(7) };
      const { body: error } = await confirmar(cotizacion.id, {
        orden,
        pagos: [pago(10)],
      }).expect(409);
      expect(error.message).toContain('OI');
      expect(await stockLunas(calidadId)).toEqual({ '-1/-0.5': 1 });

      const { body: venta } = await confirmar(cotizacion.id, {
        orden,
        laboratorio: ['OI'],
      }).expect(200);
      expect(await stockLunas(calidadId)).toEqual({ '-1/-0.5': 0 });
      const ordenId = venta.ordenes[0].id;
      const { body: trabajo } = await vendedor.get(`/api/ordenes/${ordenId}`);
      expect(trabajo.lunas.map((l: { origen: string }) => l.origen)).toEqual([
        'STOCK',
        'LABORATORIO',
      ]);
      // Con una luna por llegar no se puede empezar el montaje.
      expect(trabajo.siguientes).toEqual(['EN_LABORATORIO']);

      const lineaId = trabajo.lunas[1].linea.id;
      const costos = [{ lineaId, costoUnitario: 35.5 }];
      await vendedor
        .put(`/api/ordenes/${ordenId}/costos`)
        .send({ costos })
        .expect(403);
      const { body: guardados } = await admin
        .put(`/api/ordenes/${ordenId}/costos`)
        .send({ costos })
        .expect(200);
      expect(guardados).toEqual([{ lineaId, costoUnitario: '35.5' }]);
    });

    it('cotiza de cerca, progresivos y medidas sin precio de lista', async () => {
      const calidadId = await nuevaCalidad([]);
      const recetaId = await nuevaReceta({
        tipoVision: 'PROGRESIVO',
        od: { ...ojo, adicion: 2 },
        oi: { esfera: -1.25, cilindro: 0, adicion: 2 },
      });
      const { body: cerca } = await cotizar({
        recetaId,
        lunas: lunas(calidadId, { uso: 'CERCA' }),
      }).expect(201);
      expect(
        cerca.lineas.map((l: { esfera: string }) => Number(l.esfera)),
      ).toEqual([1, 0.75]);

      const progresivo = lunas(calidadId, { tipoVision: 'PROGRESIVO' });
      await cotizar({ recetaId, lunas: progresivo }).expect(400);
      const { body } = await cotizar({
        recetaId,
        lunas: { ...progresivo, precioUnitario: 250 },
      }).expect(201);
      expect(body.total).toBe('500');
      expect(body.lunas).toEqual([
        { ojo: 'OD', origen: 'LABORATORIO' },
        { ojo: 'OI', origen: 'LABORATORIO' },
      ]);

      const { body: opciones } = await vendedor
        .get('/api/ventas/opciones-lunas')
        .query({ recetaId, tipoVision: 'MONOFOCAL' })
        .expect(200);
      expect(
        opciones.calidades.find((c: { id: string }) => c.id === calidadId).ojos,
      ).toEqual([
        { ojo: 'OD', origen: 'LABORATORIO', precio: '80' },
        { ojo: 'OI', origen: 'LABORATORIO', precio: '80' },
      ]);
    });

    it('limita el descuento por rol y respeta el que autorizó el administrador', async () => {
      const { id: articuloId } = await nuevoArticulo(5, { precio: 100 });
      const con = (cantidad: number, descuento: number) => ({
        articulos: [{ articuloId, cantidad }],
        descuento,
      });
      await cotizar(con(1, 10.01)).expect(400);
      const { body } = await cotizar(con(1, 10)).expect(201);
      const ruta = `/api/ventas/${body.id}`;
      await admin.put(ruta).send(con(1, 30)).expect(200);
      await vendedor.put(ruta).send(con(2, 60)).expect(200);
      await vendedor.put(ruta).send(con(2, 61)).expect(400);
      await cotizar(con(1, 101), admin).expect(400);
    });

    it('dos ventas a la vez de la última unidad: solo una se confirma', async () => {
      const { id: articuloId } = await nuevoArticulo(1);
      const ventas = await Promise.all(
        [1, 2].map(async () => {
          const { body } = await cotizar({
            articulos: [{ articuloId, cantidad: 1 }],
          }).expect(201);
          return body.id as string;
        }),
      );
      const respuestas = await Promise.all(
        ventas.map((id) => confirmar(id, { pagos: [pago(150)] })),
      );
      expect(new Set(respuestas.map((r) => r.status))).toEqual(
        new Set([200, 409]),
      );
      expect(await stockDe(articuloId)).toBe(0);
      expect(
        await prisma.pago.count({ where: { ventaId: { in: ventas } } }),
      ).toBe(1);
    });

    it('al anular devuelve el dinero y las lunas sin cortar', async () => {
      const { venta, calidadId, montura } = await ventaCompleta();
      const anular = (datos: object) =>
        vendedor.post(`/api/ventas/${venta.id}/anular`).send(datos);
      await anular({ motivo: 'Desistió' }).expect(400);
      const { body } = await anular({
        motivo: 'Desistió',
        metodoReembolso: 'EFECTIVO',
      }).expect(200);
      expect(body).toMatchObject({
        estado: 'ANULADA',
        pagado: '0',
        saldo: '0',
        ordenes: [{ estado: 'ANULADA' }],
      });
      expect(body.pagos.map((p: { monto: string }) => p.monto)).toEqual([
        '310',
        '-310',
      ]);
      expect(await stockDe(montura.id)).toBe(3);
      expect(await stockLunas(calidadId)).toEqual({
        '-1/-0.5': 2,
        '-1.25/0': 2,
      });
    });

    it('una luna ya cortada no vuelve al stock al anular', async () => {
      const { venta, calidadId, montura } = await ventaCompleta();
      await avanzar(venta.ordenes[0].id, 'EN_MONTAJE');
      await vendedor
        .post(`/api/ventas/${venta.id}/anular`)
        .send({ motivo: 'Desistió', metodoReembolso: 'YAPE' })
        .expect(200);
      expect(await stockDe(montura.id)).toBe(3);
      expect(await stockLunas(calidadId)).toEqual({
        '-1/-0.5': 1,
        '-1.25/0': 1,
      });
    });

    it('devuelve por partes sin perder céntimos y repone por garantía', async () => {
      const { venta, calidadId, montura } = await ventaCompleta();
      const devolver = (datos: object) =>
        vendedor.post(`/api/ventas/${venta.id}/devoluciones`).send(datos);
      const [od, , marco] = venta.lineas as { id: string }[];
      const garantia = {
        tipo: 'GARANTIA',
        motivo: 'Antirreflejo pelado',
        lineas: [{ lineaId: od.id, cantidad: 1 }],
        orden: { fechaPrometida: masDias(4) },
      };
      await devolver(garantia).expect(409); // todavía no se entrega
      await avanzar(venta.ordenes[0].id, ...TALLER, 'ENTREGADA');

      const { body: repuesta } = await devolver(garantia).expect(200);
      expect(repuesta).toMatchObject({ estado: 'PAGADA', devuelto: '0' });
      expect(repuesta.ordenes[1]).toMatchObject({
        garantia: true,
        estado: 'REGISTRADA',
      });
      expect(await stockLunas(calidadId)).toEqual({
        '-1/-0.5': 0,
        '-1.25/0': 1,
      });

      const devolucion = {
        tipo: 'DEVOLUCION',
        motivo: 'No le quedó',
        lineas: [{ lineaId: marco.id, cantidad: 1, reingresa: true }],
        metodoReembolso: 'EFECTIVO',
      };
      const { body: devuelta } = await devolver(devolucion).expect(200);
      expect(devuelta).toMatchObject({
        estado: 'PAGADA',
        devuelto: '150',
        pagado: '160',
        saldo: '0',
      });
      expect(await stockDe(montura.id)).toBe(3);
      await devolver(devolucion).expect(409);
    });

    it('la devolución de una venta con descuento reparte bien el importe', async () => {
      const { id: articuloId } = await nuevoArticulo(3, { precio: 33.33 });
      const { body: cotizacion } = await cotizar({
        articulos: [{ articuloId, cantidad: 3 }],
        descuento: 5,
      }).expect(201);
      const { body: venta } = await confirmar(cotizacion.id, {
        pagos: [pago(94.99)],
      }).expect(200);
      for (const devuelto of ['31.66', '63.33', '94.99']) {
        const { body } = await vendedor
          .post(`/api/ventas/${venta.id}/devoluciones`)
          .send({
            tipo: 'DEVOLUCION',
            motivo: 'Cambio de idea',
            lineas: [{ lineaId: venta.lineas[0].id, cantidad: 1 }],
            metodoReembolso: 'EFECTIVO',
          })
          .expect(200);
        expect(body).toMatchObject({ devuelto, saldo: '0' });
      }
    });

    it('imprime la cotización y la orden', async () => {
      const { venta } = await ventaCompleta();
      for (const ruta of [
        `/api/ventas/${venta.id}/pdf`,
        `/api/ordenes/${venta.ordenes[0].id}/pdf`,
      ]) {
        const { body } = await vendedor.get(ruta).buffer().expect(200);
        const contenido = (body as Buffer).toString('latin1');
        expect(contenido.match(/\/Type \/Page\b/g)).toHaveLength(1);
      }
    });
  });

  describe('órdenes', () => {
    it('sigue los estados en orden, guarda quién los cambió y cobra antes de entregar', async () => {
      const { venta } = await ventaCompleta({ pagos: [pago(100)] });
      const { id } = venta.ordenes[0];
      const pasar = (estado: string, http = vendedor) =>
        http.post(`/api/ordenes/${id}/estado`).send({ estado });
      await pasar('LISTA').expect(409);
      await pasar('EN_MONTAJE', optometrista).expect(403);
      await avanzar(id, ...TALLER);
      const { body: error } = await pasar('ENTREGADA').expect(409);
      expect(error.message).toContain('210.00');
      const { body: visto } = await optometrista.get(`/api/ordenes/${id}`);
      expect(visto.venta.saldo).toBeUndefined();

      await vendedor
        .post(`/api/ventas/${venta.id}/pagos`)
        .send({ pagos: [pago(210)] })
        .expect(200);
      const { body } = await pasar('ENTREGADA').expect(200);
      expect(body.fechaEntrega).not.toBeNull();
      expect(body.siguientes).toEqual([]);
      expect(body.eventos.map((e: { estado: string }) => e.estado)).toEqual([
        'ENTREGADA',
        'LISTA',
        'CONTROL_CALIDAD',
        'EN_MONTAJE',
        'REGISTRADA',
      ]);
    });

    it('avisa de las atrasadas y las busca por código o paciente', async () => {
      const { venta } = await ventaCompleta();
      const { id, codigo } = venta.ordenes[0];
      await prisma.transaccionSistema((tx) =>
        tx.ordenTrabajo.update({
          where: { id },
          data: { fechaPrometida: new Date(`${masDias(-1)}T00:00:00Z`) },
        }),
      );
      const { body } = await vendedor
        .get('/api/ordenes')
        .query({ atrasadas: true })
        .expect(200);
      expect(body.ordenes.map((o: { id: string }) => o.id)).toEqual([id]);
      expect(body.resumen.atrasadas).toBe(1);
      const { body: hallada } = await vendedor
        .get('/api/ordenes')
        .query({ buscar: codigo.toLowerCase() });
      expect(hallada.total).toBe(1);
      await avanzar(id, ...TALLER);
      const { body: despues } = await vendedor.get('/api/ordenes');
      expect(despues.resumen.atrasadas).toBe(0);
    });
  });

  describe('caja', () => {
    it('cuadra el efectivo, exige explicar la diferencia y no cobra cerrada', async () => {
      const actual = async () =>
        (await vendedor.get('/api/caja/actual').expect(200)).body.caja;
      const inicial = await actual();
      await vendedor
        .post('/api/caja/cerrar')
        .send({ montoArqueo: Number(inicial.totales.efectivo) })
        .expect(201);
      expect(await actual()).toBeNull();

      const { id: articuloId } = await nuevoArticulo(5, { precio: 100 });
      const vender = async (...pagos: object[]) => {
        const { body } = await cotizar({
          articulos: [{ articuloId, cantidad: 1 }],
        }).expect(201);
        return confirmar(body.id, { pagos });
      };
      expect((await vender(pago(100))).status).toBe(409);
      expect(await stockDe(articuloId)).toBe(5);

      await abrirCaja().expect(201);
      await abrirCaja().expect(409);
      expect((await vender(pago(60), pago(40, 'PLIN'))).status).toBe(200);
      const mover = (tipo: string, monto: number) =>
        vendedor
          .post('/api/caja/movimientos')
          .send({ tipo, monto, concepto: 'Prueba de caja' });
      await mover('EGRESO', 161).expect(409);
      await mover('EGRESO', 25.5).expect(201);
      const caja = await actual();
      expect(caja.totales.efectivo).toBe('134.5');
      const cerrar = (datos: object) =>
        vendedor.post('/api/caja/cerrar').send(datos);
      await cerrar({ montoArqueo: 130 }).expect(400);
      const { body: cerrada } = await cerrar({
        montoArqueo: 130,
        observaciones: 'Faltó un vuelto',
      }).expect(201);
      expect(cerrada).toMatchObject({
        montoEsperado: '134.5',
        montoArqueo: '130',
      });
      await expect(
        prisma.transaccionSistema((tx) =>
          tx.pago.updateMany({ data: { monto: 1 } }),
        ),
      ).rejects.toThrow(/no se pueden modificar/);
      await abrirCaja().expect(201);
    });
  });

  describe('avisos de lunas vendidas', () => {
    const RUTA = '/api/inventario/avisos';
    const pendientes = async (http: Http) =>
      (await http.get(`${RUTA}/pendientes`).expect(200)).body as {
        nuevos: number;
        ultimo: { fecha: string } | null;
      };

    it('avisa al administrador y al optometrista qué par se vendió, a cada uno por separado', async () => {
      const antes = await pendientes(optometrista);
      const { venta } = await ventaCompleta();
      const aviso = await pendientes(optometrista);
      expect(aviso.nuevos).toBe(antes.nuevos + 1);
      expect(aviso.ultimo).toMatchObject({
        venta: { id: venta.id },
        vendedor: 'Prueba VENDEDOR',
        lunas: [
          { ojo: 'OD', esfera: '-1', cilindro: '-0.5' },
          { ojo: 'OI', esfera: '-1.25', cilindro: '0' },
        ],
      });

      const { body } = await admin.get(RUTA).expect(200);
      expect(body.registros[0]).toMatchObject({
        nuevo: true,
        anulada: false,
        garantia: false,
        lunas: [
          { origen: 'STOCK', quedan: 1 },
          { origen: 'STOCK', quedan: 1 },
        ],
      });

      const delAdmin = (await pendientes(admin)).nuevos;
      await optometrista
        .post(`${RUTA}/vistos`)
        .send({ hasta: aviso.ultimo!.fecha })
        .expect(204);
      expect(await pendientes(optometrista)).toEqual({
        nuevos: 0,
        ultimo: null,
      });
      expect((await pendientes(admin)).nuevos).toBe(delAdmin);

      // Una fecha futura no silencia las ventas que vengan.
      await optometrista
        .post(`${RUTA}/vistos`)
        .send({ hasta: '2099-01-01T00:00:00Z' })
        .expect(204);
      await ventaCompleta();
      expect((await pendientes(optometrista)).nuevos).toBe(1);
    });

    it('una cotización no avisa, y el vendedor no recibe avisos', async () => {
      const { nuevos } = await pendientes(admin);
      const calidadId = await nuevaCalidad([]);
      await cotizar({
        recetaId: await nuevaReceta(),
        lunas: lunas(calidadId),
      }).expect(201);
      expect((await pendientes(admin)).nuevos).toBe(nuevos);
      await vendedor.get(RUTA).expect(403);
      await vendedor.get(`${RUTA}/pendientes`).expect(403);
    });
  });
});

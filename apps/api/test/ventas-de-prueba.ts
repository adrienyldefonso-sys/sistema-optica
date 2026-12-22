import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import type { Prisma } from '../src/generated/prisma/client.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

type Linea = {
  descripcion: string;
  cantidad?: number;
  precio: number;
  /** Con calidad es una luna; con artículo, una montura; sin ambos, un servicio. */
  calidadId?: string;
  articuloId?: string;
  costo?: number;
};

/** Guarda una venta confirmada sin pasar por el módulo de ventas. */
export function crearVenta(
  app: INestApplication<App>,
  datos: {
    sedeId: string;
    vendedorId: string;
    lineas: Linea[];
    descuento?: number;
    fecha?: string;
    pagos?: { metodo: 'EFECTIVO' | 'YAPE'; monto: number }[];
    pacienteId?: string;
  },
) {
  const { sedeId, vendedorId, descuento = 0, pagos = [] } = datos;
  const fecha = datos.fecha ? new Date(datos.fecha) : new Date();
  return app.get(PrismaService).transaccionSistema(async (tx) => {
    const servicio = await tx.servicio.upsert({
      where: { nombre: 'Servicio de prueba' },
      create: { nombre: 'Servicio de prueba', precio: 10 },
      update: {},
    });
    const caja =
      (await tx.caja.findFirst({ where: { sedeId, cerradaEn: null } })) ??
      (await tx.caja.create({
        data: { sedeId, abiertaPorId: vendedorId, montoInicial: 0 },
      }));
    const subtotal = datos.lineas.reduce(
      (suma, l) => suma + l.precio * (l.cantidad ?? 1),
      0,
    );
    const total = subtotal - descuento;
    const pagado = pagos.reduce((suma, p) => suma + p.monto, 0);
    return tx.venta.create({
      data: {
        sedeId,
        vendedorId,
        pacienteId: datos.pacienteId,
        fecha,
        validaHasta: fecha,
        subtotal,
        descuento,
        total,
        pagado,
        saldo: total - pagado,
        estado: total === pagado ? 'PAGADA' : 'PENDIENTE_PAGO',
        lineas: {
          create: datos.lineas.map((l, posicion) => {
            const cantidad = l.cantidad ?? 1;
            const base = {
              posicion,
              descripcion: l.descripcion,
              cantidad,
              precioUnitario: l.precio,
              importe: l.precio * cantidad,
              costoUnitario: l.costo,
            };
            if (l.calidadId) {
              return {
                ...base,
                tipo: 'LUNA' as const,
                calidadId: l.calidadId,
                tipoVision: 'MONOFOCAL' as const,
                ojo: 'OD' as const,
                esfera: -1,
                cilindro: 0,
              };
            }
            return l.articuloId
              ? {
                  ...base,
                  tipo: 'ARTICULO' as const,
                  articuloId: l.articuloId,
                }
              : {
                  ...base,
                  tipo: 'SERVICIO' as const,
                  servicioId: servicio.id,
                };
          }) satisfies Prisma.VentaLineaUncheckedCreateWithoutVentaInput[],
        },
        pagos: {
          create: pagos.map((p) => ({
            ...p,
            cajaId: caja.id,
            usuarioId: vendedorId,
            fecha,
          })),
        },
      },
      include: { lineas: { orderBy: { posicion: 'asc' } } },
    });
  });
}

/** El cliente devuelve unidades de una línea, por el importe dado. */
export function devolver(
  app: INestApplication<App>,
  usuarioId: string,
  linea: { id: string; ventaId: string },
  { importe, reingresa = true }: { importe: number; reingresa?: boolean },
) {
  return app.get(PrismaService).transaccionSistema(async (tx) => {
    await tx.devolucion.create({
      data: {
        ventaId: linea.ventaId,
        tipo: 'DEVOLUCION',
        motivo: 'No le quedó',
        importe,
        usuarioId,
        lineas: { create: { lineaId: linea.id, cantidad: 1, reingresa } },
      },
    });
    await tx.ventaLinea.update({
      where: { id: linea.id },
      data: { devueltas: { increment: 1 } },
    });
    const venta = await tx.venta.findUniqueOrThrow({
      where: { id: linea.ventaId },
    });
    const devuelto = venta.devuelto.plus(importe);
    const saldo = venta.total.minus(devuelto).minus(venta.pagado);
    await tx.venta.update({
      where: { id: venta.id },
      data: {
        devuelto,
        saldo,
        estado: saldo.isZero() ? 'PAGADA' : 'PENDIENTE_PAGO',
      },
    });
  });
}

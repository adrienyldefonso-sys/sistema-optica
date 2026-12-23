import { Injectable } from '@nestjs/common';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import {
  aFecha,
  hoyEnLima,
  instanteEnLima,
  sumarDias,
} from '../comun/fechas.js';
import { Prisma } from '../generated/prisma/client.js';
import type { EstadoOrden } from '../generated/prisma/enums.js';
import { type Modulo, tienePermiso } from '../permisos/matriz.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CONFIRMADA } from './reportes.service.js';

const DIAS = 14;
const EN_CURSO: EstadoOrden[] = [
  'REGISTRADA',
  'EN_LABORATORIO',
  'EN_MONTAJE',
  'CONTROL_CALIDAD',
];

/** Resumen del día de la sede (RF-45). Una sección en `null` no es para ese rol. */
@Injectable()
export class TableroService {
  constructor(private readonly prisma: PrismaService) {}

  async ver(usuario: UsuarioSesion) {
    const hoy = hoyEnLima();
    const { sedeId } = usuario;
    const si = <T>(modulo: Modulo, seccion: () => Promise<T>) =>
      tienePermiso(usuario.rol, modulo, 'ver') ? seccion() : null;
    const [ventas, misVentas, caja, ordenes, stock, compras, citas] =
      await Promise.all([
        si('reportes', () => this.ventas(sedeId, hoy)),
        // Quien vende sin ver los reportes ve lo suyo.
        tienePermiso(usuario.rol, 'reportes', 'ver')
          ? null
          : si('ventas', () => this.ventasDelDia(sedeId, hoy, usuario.id)),
        si('caja', () =>
          this.prisma.caja.findFirst({
            where: { sedeId, cerradaEn: null },
            select: {
              abiertaEn: true,
              abiertaPor: { select: { nombre: true } },
            },
          }),
        ),
        si('ordenes', () => this.ordenes(sedeId, hoy)),
        si('inventario', () => this.stock(sedeId)),
        si('compras', () => this.compras(sedeId, hoy)),
        si('agenda', () => this.citas(usuario, hoy)),
      ]);
    return {
      hoy,
      ventas,
      misVentas,
      /** Sin permiso es `null`; con permiso y sin turno abierto, `{ abierta: null }`. */
      caja: tienePermiso(usuario.rol, 'caja', 'ver') ? { abierta: caja } : null,
      ordenes,
      stock,
      compras,
      citas,
    };
  }

  private async ventas(sedeId: string, hoy: string) {
    const [dia, porDia, [cobro], [deuda]] = await Promise.all([
      this.ventasDelDia(sedeId, hoy),
      this.prisma.$queryRaw<{ dia: string; ventas: number; neto: string }[]>`
        SELECT to_char(d, 'YYYY-MM-DD') AS "dia", count(v."id")::int AS "ventas",
          coalesce(sum(v."total" - v."devuelto"), 0)::text AS "neto"
        FROM generate_series(${sumarDias(hoy, 1 - DIAS)}::timestamp, ${hoy}::timestamp, '1 day') d
        LEFT JOIN "Venta" v ON v."sedeId" = ${sedeId} AND ${CONFIRMADA}
          AND v."fecha" >= d + interval '5 hours' AND v."fecha" < d + interval '29 hours'
        GROUP BY d ORDER BY d`,
      this.prisma.$queryRaw<{ cobrado: string }[]>`
        SELECT coalesce(sum(p."monto"), 0)::text AS "cobrado"
        FROM "Pago" p JOIN "Venta" v ON v."id" = p."ventaId"
        WHERE v."sedeId" = ${sedeId} AND p."fecha" >= ${instanteEnLima(hoy)}`,
      this.prisma.$queryRaw<{ porCobrar: string; deudores: number }[]>`
        SELECT coalesce(sum(v."saldo"), 0)::text AS "porCobrar", count(*)::int AS "deudores"
        FROM "Venta" v WHERE v."sedeId" = ${sedeId} AND ${CONFIRMADA} AND v."saldo" > 0`,
    ]);
    return { ...dia, ...cobro, ...deuda, porDia };
  }

  private async ventasDelDia(sedeId: string, hoy: string, vendedorId?: string) {
    const [fila] = await this.prisma.$queryRaw<
      { ventas: number; neto: string }[]
    >`
      SELECT count(*)::int AS "ventas",
        coalesce(sum(v."total" - v."devuelto"), 0)::text AS "neto"
      FROM "Venta" v
      WHERE v."sedeId" = ${sedeId} AND ${CONFIRMADA} AND v."fecha" >= ${instanteEnLima(hoy)}
        ${vendedorId ? Prisma.sql`AND v."vendedorId" = ${vendedorId}` : Prisma.empty}`;
    return fila;
  }

  private async ordenes(sedeId: string, hoy: string) {
    const enCurso = { venta: { sedeId }, estado: { in: EN_CURSO } };
    const [pendientes, atrasadas, listas, proximas] = await Promise.all([
      this.prisma.ordenTrabajo.count({ where: enCurso }),
      this.prisma.ordenTrabajo.count({
        where: { ...enCurso, fechaPrometida: { lt: aFecha(hoy) } },
      }),
      this.prisma.ordenTrabajo.count({
        where: { venta: { sedeId }, estado: 'LISTA' },
      }),
      this.prisma.ordenTrabajo.findMany({
        where: enCurso,
        select: {
          id: true,
          codigo: true,
          estado: true,
          fechaPrometida: true,
          receta: {
            select: {
              paciente: { select: { nombres: true, apellidos: true } },
            },
          },
        },
        orderBy: [{ fechaPrometida: 'asc' }, { creadaEn: 'asc' }],
        take: 8,
      }),
    ]);
    return { pendientes, atrasadas, listas, proximas };
  }

  /** Lo que llegó a su mínimo; solo avisan los productos que tienen uno. */
  private async stock(sedeId: string) {
    const { lunaVariante, articulo } = this.prisma;
    const lunas = {
      sedeId,
      calidad: { activa: true },
      stockMinimo: { gt: 0 },
      stockActual: { lte: lunaVariante.fields.stockMinimo },
    };
    const [criticas, articulos, primeras] = await Promise.all([
      lunaVariante.count({ where: lunas }),
      articulo.count({
        where: {
          sedeId,
          activo: true,
          stockMinimo: { gt: 0 },
          stock: { lte: articulo.fields.stockMinimo },
        },
      }),
      lunaVariante.findMany({
        where: lunas,
        select: {
          id: true,
          esfera: true,
          cilindro: true,
          stockActual: true,
          stockMinimo: true,
          calidad: { select: { nombre: true } },
        },
        orderBy: [{ stockActual: 'asc' }, { stockMinimo: 'desc' }],
        take: 8,
      }),
    ]);
    return { lunas: criticas, articulos, primeras };
  }

  /** Las citas de hoy. El optometrista ve las suyas; los demás, las de la sede. */
  private citas({ id, rol, sedeId }: UsuarioSesion, hoy: string) {
    return this.prisma.cita.findMany({
      where: {
        sedeId,
        optometristaId: rol === 'OPTOMETRISTA' ? id : undefined,
        estado: { not: 'CANCELADA' },
        inicio: {
          gte: instanteEnLima(hoy),
          lt: instanteEnLima(sumarDias(hoy, 1)),
        },
      },
      select: {
        id: true,
        inicio: true,
        nombre: true,
        motivo: true,
        estado: true,
        pacienteId: true,
        optometrista: { select: { nombre: true } },
      },
      orderBy: { inicio: 'asc' },
    });
  }

  private async compras(sedeId: string, hoy: string) {
    const enCamino = {
      sedeId,
      estado: { in: ['PENDIENTE' as const, 'PARCIAL' as const] },
    };
    const [porLlegar, atrasadas] = await Promise.all([
      this.prisma.ordenCompra.count({ where: enCamino }),
      this.prisma.ordenCompra.count({
        where: { ...enCamino, fechaEsperada: { lt: aFecha(hoy) } },
      }),
    ]);
    return { porLlegar, atrasadas };
  }
}

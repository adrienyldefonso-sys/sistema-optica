import { Injectable } from '@nestjs/common';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { rangoEnLima } from '../comun/fechas.js';
import { Prisma } from '../generated/prisma/client.js';
import type { MetodoPago, TipoVision } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { PeriodoDto, SinRotacionDto } from './reportes.dto.js';

/** Cotizaciones y anuladas no son ventas. */
export const CONFIRMADA = Prisma.sql`v."estado" IN ('PENDIENTE_PAGO', 'PAGADA')`;

/** Las fechas se guardan en UTC; el día que importa es el de Lima. */
const diaDe = (columna: Prisma.Sql) =>
  Prisma.sql`to_char(${columna} - interval '5 hours', 'YYYY-MM-DD')`;

/**
 * Reportes de la sede. Una venta cuenta el día en que se confirmó, y lo devuelto
 * se resta de esa misma venta; el dinero cuenta el día en que entró o salió de caja.
 * Todos los importes llevan IGV.
 */
@Injectable()
export class ReportesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Por día, vendedor, producto y método de pago (RF-43). */
  async ventas({ sedeId }: UsuarioSesion, { desde, hasta }: PeriodoDto) {
    const { inicio, fin } = rangoEnLima(desde, hasta);
    const enPeriodo = Prisma.sql`
      v."sedeId" = ${sedeId} AND ${CONFIRMADA}
      AND v."fecha" >= ${inicio} AND v."fecha" < ${fin}`;
    const [[resumen], porDia, porVendedor, porProducto, porMetodo] =
      await Promise.all([
        this.prisma.$queryRaw<
          {
            ventas: number;
            descuento: string;
            devuelto: string;
            neto: string;
            porCobrar: string;
          }[]
        >`
        SELECT count(*)::int AS "ventas",
          coalesce(sum("descuento"), 0)::text AS "descuento",
          coalesce(sum("devuelto"), 0)::text AS "devuelto",
          coalesce(sum("total" - "devuelto"), 0)::text AS "neto",
          coalesce(sum("saldo"), 0)::text AS "porCobrar"
        FROM "Venta" v WHERE ${enPeriodo}`,
        this.prisma.$queryRaw<{ dia: string; ventas: number; neto: string }[]>`
        SELECT ${diaDe(Prisma.sql`v."fecha"`)} AS "dia", count(*)::int AS "ventas",
          sum(v."total" - v."devuelto")::text AS "neto"
        FROM "Venta" v WHERE ${enPeriodo} GROUP BY 1 ORDER BY 1`,
        this.prisma.$queryRaw<
          { id: string; nombre: string; ventas: number; neto: string }[]
        >`
        SELECT u."id", u."nombre", count(*)::int AS "ventas",
          sum(v."total" - v."devuelto")::text AS "neto"
        FROM "Venta" v JOIN "Usuario" u ON u."id" = v."vendedorId"
        WHERE ${enPeriodo} GROUP BY u."id"
        ORDER BY sum(v."total" - v."devuelto") DESC, u."nombre"`,
        this.prisma.$queryRaw<
          {
            grupo:
              'LUNA' | 'MONTURA' | 'ACCESORIO' | 'LENTE_CONTACTO' | 'SERVICIO';
            nombre: string | null;
            unidades: number;
            neto: string;
          }[]
        >`
        WITH l AS (${this.lineasNetas(enPeriodo)})
        SELECT coalesce(a."tipo"::text, l."tipo"::text) AS "grupo", c."nombre",
          sum(l."unidades")::int AS "unidades", round(sum(l."neto"), 2)::text AS "neto"
        FROM l LEFT JOIN "Articulo" a ON a."id" = l."articuloId"
          LEFT JOIN "CalidadLuna" c ON c."id" = l."calidadId"
        GROUP BY 1, 2 ORDER BY sum(l."neto") DESC`,
        this.prisma.$queryRaw<{ metodo: MetodoPago; monto: string }[]>`
        SELECT p."metodo", sum(p."monto")::text AS "monto"
        FROM "Pago" p JOIN "Venta" v ON v."id" = p."ventaId"
        WHERE v."sedeId" = ${sedeId} AND p."fecha" >= ${inicio} AND p."fecha" < ${fin}
        GROUP BY 1 ORDER BY sum(p."monto") DESC`,
      ]);
    return {
      desde,
      hasta,
      resumen: {
        ...resumen,
        cobrado: porMetodo
          .reduce((suma, p) => suma.plus(p.monto), new Prisma.Decimal(0))
          .toFixed(2),
      },
      porDia,
      porVendedor,
      porProducto,
      porMetodo,
    };
  }

  /**
   * Margen de las lunas por calidad (RF-44). Las lunas vendidas sin costo conocido
   * se cuentan aparte: no entran al margen, porque parecería todo ganancia.
   */
  async margen({ sedeId }: UsuarioSesion, { desde, hasta }: PeriodoDto) {
    const { inicio, fin } = rangoEnLima(desde, hasta);
    const calidades = await this.prisma.$queryRaw<
      {
        id: string;
        nombre: string;
        unidades: number;
        sinCosto: number;
        neto: string;
        netoConCosto: string;
        costo: string;
        margen: string;
        perdidas: number;
        costoPerdidas: string;
      }[]
    >`
      WITH l AS (${this.lineasNetas(Prisma.sql`
        v."sedeId" = ${sedeId} AND ${CONFIRMADA}
        AND v."fecha" >= ${inicio} AND v."fecha" < ${fin}`)}),
      ventas AS (
        SELECT "calidadId", sum("unidades")::int AS unidades,
          coalesce(sum("unidades") FILTER (WHERE "costoUnitario" IS NULL), 0)::int AS sin_costo,
          sum("neto") AS neto,
          coalesce(sum("neto") FILTER (WHERE "costoUnitario" IS NOT NULL), 0) AS neto_con_costo,
          coalesce(sum("costoUnitario" * ("cantidad" - "reingresadas")), 0) AS costo
        FROM l WHERE "calidadId" IS NOT NULL GROUP BY 1
      ),
      perdidas AS (
        SELECT lv."calidadId", -sum(m."cantidad")::int AS unidades,
          -sum(m."cantidad" * coalesce(m."costoUnitario", 0)) AS costo
        FROM "MovimientoInventario" m JOIN "LunaVariante" lv ON lv."id" = m."lunaVarianteId"
        WHERE lv."sedeId" = ${sedeId} AND m."tipo" IN ('MERMA', 'ROTURA', 'GARANTIA')
          AND m."cantidad" < 0
          AND m."fecha" >= ${inicio} AND m."fecha" < ${fin}
        GROUP BY 1
      )
      SELECT c."id", c."nombre", coalesce(v.unidades, 0) AS "unidades",
        coalesce(v.sin_costo, 0) AS "sinCosto",
        round(coalesce(v.neto, 0), 2)::text AS "neto",
        round(coalesce(v.neto_con_costo, 0), 2)::text AS "netoConCosto",
        round(coalesce(v.costo, 0), 2)::text AS "costo",
        round(coalesce(v.neto_con_costo - v.costo, 0), 2)::text AS "margen",
        coalesce(p.unidades, 0) AS "perdidas",
        round(coalesce(p.costo, 0), 2)::text AS "costoPerdidas"
      FROM "CalidadLuna" c LEFT JOIN ventas v ON v."calidadId" = c."id"
        LEFT JOIN perdidas p ON p."calidadId" = c."id"
      WHERE v."calidadId" IS NOT NULL OR p."calidadId" IS NOT NULL
      ORDER BY coalesce(v.neto_con_costo - v.costo, 0) DESC, c."nombre"`;
    return { desde, hasta, calidades };
  }

  /**
   * Lunas y artículos con stock que no se venden hace `dias` (RF-44). Lo que
   * ingresó por primera vez en ese plazo no cuenta: aún no tuvo oportunidad.
   */
  async sinRotacion({ sedeId }: UsuarioSesion, { dias }: SinRotacionDto) {
    const limite = new Date(Date.now() - dias * 86_400_000);
    const fechas = (columna: Prisma.Sql) => Prisma.sql`
      LEFT JOIN LATERAL (
        SELECT max(m."fecha") FILTER (WHERE m."tipo" = 'VENTA') AS venta,
          min(m."fecha") AS primero
        FROM "MovimientoInventario" m WHERE ${columna}
      ) f ON true`;
    const [lunas, articulos] = await Promise.all([
      this.prisma.$queryRaw<
        {
          id: string;
          calidad: string;
          tipoVision: TipoVision;
          esfera: string;
          cilindro: string;
          stock: number;
          valor: string;
          ultimaVenta: Date | null;
        }[]
      >`
        SELECT lv."id", c."nombre" AS "calidad", lv."tipoVision",
          lv."esfera"::text, lv."cilindro"::text, lv."stockActual" AS "stock",
          round(lv."stockActual" * lv."costoPromedio", 2)::text AS "valor",
          f.venta AS "ultimaVenta"
        FROM "LunaVariante" lv JOIN "CalidadLuna" c ON c."id" = lv."calidadId"
        ${fechas(Prisma.sql`m."lunaVarianteId" = lv."id"`)}
        WHERE lv."sedeId" = ${sedeId} AND lv."stockActual" > 0
          AND f.primero < ${limite} AND (f.venta IS NULL OR f.venta < ${limite})
        ORDER BY lv."stockActual" * lv."costoPromedio" DESC, lv."stockActual" DESC, lv."id"`,
      this.prisma.$queryRaw<
        {
          id: string;
          nombre: string;
          codigoBarras: string;
          stock: number;
          valor: string;
          ultimaVenta: Date | null;
        }[]
      >`
        SELECT a."id",
          concat_ws(' ', a."marca", a."modelo", a."color", a."talla", a."graduacion") AS "nombre",
          a."codigoBarras", a."stock",
          round(a."stock" * a."costoPromedio", 2)::text AS "valor",
          f.venta AS "ultimaVenta"
        FROM "Articulo" a
        ${fechas(Prisma.sql`m."articuloId" = a."id"`)}
        WHERE a."sedeId" = ${sedeId} AND a."stock" > 0
          AND f.primero < ${limite} AND (f.venta IS NULL OR f.venta < ${limite})
        ORDER BY a."stock" * a."costoPromedio" DESC, a."stock" DESC, a."id"`,
    ]);
    return { dias, lunas, articulos };
  }

  /**
   * Las líneas vendidas, sin lo devuelto y con su parte del descuento, que se
   * registra sobre la venta entera.
   */
  private lineasNetas(filtro: Prisma.Sql) {
    return Prisma.sql`
      SELECT l."tipo", l."articuloId", l."calidadId", l."costoUnitario", l."cantidad",
        l."cantidad" - d.devueltas AS "unidades", d.reingresadas AS "reingresadas",
        l."precioUnitario" * (l."cantidad" - d.devueltas)
          * CASE WHEN v."subtotal" = 0 THEN 1 ELSE v."total" / v."subtotal" END AS "neto"
      FROM "VentaLinea" l JOIN "Venta" v ON v."id" = l."ventaId"
      CROSS JOIN LATERAL (
        SELECT coalesce(sum(dl."cantidad"), 0) AS devueltas,
          coalesce(sum(dl."cantidad") FILTER (WHERE dl."reingresa"), 0) AS reingresadas
        FROM "DevolucionLinea" dl JOIN "Devolucion" de ON de."id" = dl."devolucionId"
        WHERE dl."lineaId" = l."id" AND de."tipo" = 'DEVOLUCION'
      ) d
      WHERE ${filtro}`;
  }
}

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import type { TipoVision } from '../generated/prisma/enums.js';
import { tienePermiso } from '../permisos/matriz.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';
import {
  type DisponibilidadDto,
  type FiltrosMovimientosDto,
  type IngresoDto,
  type MatrizDto,
  type MinimosDto,
  POR_PAGINA,
  type SalidaDto,
} from './inventario.dto.js';
import { KardexService } from './kardex.service.js';
import { aCilindroNegativo, claveMedida, type Medida } from './medidas.js';

/** Cuánto cuesta cada luna solo lo ve quien gestiona el inventario. */
const veCostos = (usuario: UsuarioSesion) =>
  tienePermiso(usuario.rol, 'inventario', 'gestionar');

@Injectable()
export class InventarioService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly kardex: KardexService,
  ) {}

  async matriz(
    { sedeId }: UsuarioSesion,
    { calidadId, tipoVision }: MatrizDto,
  ) {
    const [calidad, lunas] = await Promise.all([
      this.prisma.calidadLuna.findUniqueOrThrow({ where: { id: calidadId } }),
      this.prisma.lunaVariante.findMany({
        where: { sedeId, calidadId, tipoVision },
        select: {
          id: true,
          esfera: true,
          cilindro: true,
          stockActual: true,
          stockMinimo: true,
        },
      }),
    ]);
    return { calidad, tipoVision, lunas };
  }

  /**
   * Cuánto hay de cada calidad y tipo. Una calidad activa sin stock también
   * sale, con cero en monofocal.
   */
  resumen({ sedeId }: UsuarioSesion) {
    return this.prisma.$queryRaw<
      {
        calidadId: string;
        calidad: string;
        tipoVision: TipoVision;
        unidades: number;
        agotadas: number;
        porReponer: number;
      }[]
    >`
      SELECT c."id" AS "calidadId", c."nombre" AS "calidad",
        coalesce(v."tipoVision", 'MONOFOCAL') AS "tipoVision",
        coalesce(sum(v."stockActual"), 0)::int AS "unidades",
        (count(*) FILTER (WHERE v."stockActual" = 0))::int AS "agotadas",
        (count(*) FILTER (WHERE v."stockMinimo" > 0
          AND v."stockActual" <= v."stockMinimo"))::int AS "porReponer"
      FROM "CalidadLuna" c
      LEFT JOIN "LunaVariante" v ON v."calidadId" = c."id" AND v."sedeId" = ${sedeId}
      WHERE c."activa"
      GROUP BY c."id", v."tipoVision"
      ORDER BY c."nombre", v."tipoVision"`;
  }

  /**
   * Para prometer una fecha: por cada calidad, si las dos lunas de la receta
   * están en stock o hay que pedirlas al laboratorio (RF-21).
   */
  async disponibilidad({ sedeId }: UsuarioSesion, receta: DisponibilidadDto) {
    const { tipoVision } = receta;
    const od = aCilindroNegativo({
      esfera: receta.odEsfera,
      cilindro: receta.odCilindro,
    });
    const oi = aCilindroNegativo({
      esfera: receta.oiEsfera,
      cilindro: receta.oiCilindro,
    });
    const calidades = await this.prisma.calidadLuna.findMany({
      where: { activa: true },
      orderBy: { nombre: 'asc' },
      select: {
        id: true,
        nombre: true,
        variantes: {
          where: { sedeId, tipoVision, OR: [od, oi] },
          select: { id: true, esfera: true, cilindro: true, stockActual: true },
        },
      },
    });
    const iguales = claveMedida(od) === claveMedida(oi);
    return {
      tipoVision,
      od,
      oi,
      calidades: calidades.map(({ variantes, ...calidad }) => {
        const stockDe = (medida: Medida) =>
          variantes.find((v) => claveMedida(v) === claveMedida(medida))
            ?.stockActual ?? 0;
        const stockOd = stockDe(od);
        const stockOi = stockDe(oi);
        return {
          calidad,
          stockOd,
          stockOi,
          // Los multifocales se piden al laboratorio, como al vender. Con la
          // misma medida en ambos ojos hacen falta dos unidades.
          enStock:
            tipoVision === 'MONOFOCAL' &&
            (iguales ? stockOd >= 2 : stockOd >= 1 && stockOi >= 1),
        };
      }),
    };
  }

  alertas({ sedeId }: UsuarioSesion) {
    return this.prisma.lunaVariante.findMany({
      where: {
        sedeId,
        calidad: { activa: true },
        stockMinimo: { gt: 0 },
        stockActual: { lte: this.prisma.lunaVariante.fields.stockMinimo },
      },
      select: {
        id: true,
        tipoVision: true,
        esfera: true,
        cilindro: true,
        stockActual: true,
        stockMinimo: true,
        calidad: { select: { nombre: true } },
      },
      orderBy: [
        { stockActual: 'asc' },
        { calidad: { nombre: 'asc' } },
        { esfera: 'desc' },
        { cilindro: 'desc' },
      ],
    });
  }

  async movimientos(
    usuario: UsuarioSesion,
    { pagina, desde, hasta, calidadId, ...filtros }: FiltrosMovimientosDto,
  ) {
    const where = {
      ...filtros,
      lunaVariante: { sedeId: usuario.sedeId, calidadId },
      fecha: { gte: desde, lt: hasta },
    };
    const [total, registros] = await Promise.all([
      this.prisma.movimientoInventario.count({ where }),
      this.prisma.movimientoInventario.findMany({
        where,
        select: {
          id: true,
          numero: true,
          fecha: true,
          tipo: true,
          cantidad: true,
          saldo: true,
          costoUnitario: veCostos(usuario),
          motivo: true,
          documento: true,
          usuario: { select: { nombre: true } },
          proveedor: { select: { razonSocial: true } },
          lunaVariante: {
            select: {
              id: true,
              tipoVision: true,
              esfera: true,
              cilindro: true,
              calidad: { select: { nombre: true } },
            },
          },
        },
        orderBy: { numero: 'desc' },
        skip: (pagina - 1) * POR_PAGINA,
        take: POR_PAGINA,
      }),
    ]);
    return {
      total,
      pagina,
      paginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
      registros,
    };
  }

  luna(usuario: UsuarioSesion, id: string) {
    return this.prisma.lunaVariante.findUniqueOrThrow({
      where: { id, sedeId: usuario.sedeId },
      select: {
        id: true,
        calidadId: true,
        tipoVision: true,
        esfera: true,
        cilindro: true,
        stockActual: true,
        stockMinimo: true,
        costoPromedio: veCostos(usuario),
        calidad: { select: { nombre: true } },
      },
    });
  }

  /** Unidades y valor a costo promedio, por calidad y tipo (RF-26). */
  valorizacion({ sedeId }: UsuarioSesion) {
    return this.prisma.$queryRaw<
      {
        calidadId: string;
        calidad: string;
        tipoVision: TipoVision;
        unidades: number;
        sinCosto: number;
        valor: string;
      }[]
    >`
      SELECT c."id" AS "calidadId", c."nombre" AS "calidad", v."tipoVision",
        sum(v."stockActual")::int AS "unidades",
        coalesce(sum(v."stockActual") FILTER (WHERE v."costoPromedio" = 0), 0)::int AS "sinCosto",
        round(sum(v."stockActual" * v."costoPromedio"), 2)::text AS "valor"
      FROM "LunaVariante" v JOIN "CalidadLuna" c ON c."id" = v."calidadId"
      WHERE v."sedeId" = ${sedeId} AND v."stockActual" > 0
      GROUP BY c."id", v."tipoVision"
      ORDER BY c."nombre", v."tipoVision"`;
  }

  ingresar(usuario: UsuarioSesion, datos: IngresoDto) {
    const { sedeId } = usuario;
    const { calidadId, tipoVision, lineas } = datos;
    const proveedorId = datos.proveedorId ?? undefined;
    if (
      !veCostos(usuario) &&
      (proveedorId || lineas.some((l) => l.costoUnitario !== undefined))
    ) {
      throw new ForbiddenException(
        'Las compras y los costos los registra el administrador',
      );
    }
    return this.prisma.transaccion(async (tx) => {
      await this.exigirCalidadActiva(tx, calidadId);
      const ids = await this.kardex.asegurarVariantes(
        tx,
        { sedeId, calidadId, tipoVision },
        lineas,
      );
      await this.kardex.registrar(
        tx,
        lineas.map((linea) => ({
          lunaVarianteId: ids.get(claveMedida(linea))!,
          tipo: 'INGRESO',
          cantidad: linea.cantidad,
          costoUnitario: linea.costoUnitario,
          proveedorId,
          documento: datos.documento || undefined,
          motivo: proveedorId
            ? undefined
            : datos.fabricacionPropia
              ? 'Fabricación propia'
              : 'Inventario inicial',
        })),
      );
      return {
        medidas: lineas.length,
        unidades: lineas.reduce((suma, l) => suma + l.cantidad, 0),
      };
    });
  }

  async retirar(
    usuario: UsuarioSesion,
    id: string,
    { tipo, cantidad, motivo }: SalidaDto,
  ) {
    await this.prisma.transaccion(async (tx) => {
      await tx.lunaVariante.findUniqueOrThrow({
        where: { id, sedeId: usuario.sedeId },
        select: { id: true },
      });
      await this.kardex.registrar(tx, [
        { lunaVarianteId: id, tipo, cantidad: -cantidad, motivo },
      ]);
    });
    return this.luna(usuario, id);
  }

  /** Fija el mínimo de todas las medidas de un rango, y crea las que falten. */
  fijarMinimos({ sedeId }: UsuarioSesion, datos: MinimosDto) {
    const { calidadId, tipoVision, stockMinimo } = datos;
    const medidas: Medida[] = [];
    for (let e = datos.esferaDesde; e <= datos.esferaHasta; e += 0.25) {
      for (let c = datos.cilindroDesde; c <= datos.cilindroHasta; c += 0.25) {
        medidas.push({ esfera: e, cilindro: c });
      }
    }
    const producto = { sedeId, calidadId, tipoVision };
    return this.prisma.transaccion(async (tx) => {
      await this.exigirCalidadActiva(tx, calidadId);
      if (stockMinimo > 0) {
        await this.kardex.asegurarVariantes(tx, producto, medidas);
      }
      const { count } = await tx.lunaVariante.updateMany({
        where: {
          ...producto,
          esfera: { gte: datos.esferaDesde, lte: datos.esferaHasta },
          cilindro: { gte: datos.cilindroDesde, lte: datos.cilindroHasta },
        },
        data: { stockMinimo },
      });
      return { medidas: count };
    });
  }

  private async exigirCalidadActiva(tx: Tx, id: string) {
    const calidad = await tx.calidadLuna.findUniqueOrThrow({ where: { id } });
    if (!calidad.activa) {
      throw new BadRequestException(
        `La calidad ${calidad.nombre} está inactiva`,
      );
    }
  }
}

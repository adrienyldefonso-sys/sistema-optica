import { Injectable } from '@nestjs/common';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { paginas } from '../comun/paginas.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { numeroVenta } from '../ventas/numero.js';
import { claveMedida } from './medidas.js';

const POR_PAGINA = 30;

const select = {
  id: true,
  creadaEn: true,
  garantia: true,
  venta: {
    select: {
      id: true,
      numero: true,
      estado: true,
      vendedor: { select: { nombre: true } },
      paciente: { select: { nombres: true, apellidos: true } },
    },
  },
  lunas: {
    select: {
      origen: true,
      linea: {
        select: {
          ojo: true,
          esfera: true,
          cilindro: true,
          tipoVision: true,
          calidadId: true,
          calidad: { select: { nombre: true } },
        },
      },
    },
    orderBy: { linea: { posicion: 'asc' } },
  },
} satisfies Prisma.OrdenTrabajoSelect;

/**
 * Avisa qué lunas se vendieron. No guarda avisos aparte: toda venta con lunas, y
 * toda reposición por garantía, crea una orden en la misma transacción.
 */
@Injectable()
export class AvisosService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(usuario: UsuarioSesion, pagina: number) {
    const { sedeId } = usuario;
    const where = { venta: { sedeId } };
    const [vistos, total, ordenes] = await Promise.all([
      this.vistosHasta(usuario),
      this.prisma.ordenTrabajo.count({ where }),
      this.prisma.ordenTrabajo.findMany({
        where,
        select,
        orderBy: [{ creadaEn: 'desc' }, { id: 'desc' }],
        skip: (pagina - 1) * POR_PAGINA,
        take: POR_PAGINA,
      }),
    ]);
    const stock = await this.stockDe(
      sedeId,
      ordenes.flatMap((o) => o.lunas.map((l) => l.linea)),
    );
    return {
      total,
      pagina,
      paginas: paginas(total, POR_PAGINA),
      registros: ordenes.map((orden) => ({
        ...resumen(orden),
        nuevo: orden.creadaEn > vistos,
        lunas: orden.lunas.map(({ origen, linea }) => {
          const variante = stock.get(claveProducto(linea));
          return {
            ojo: linea.ojo,
            esfera: linea.esfera,
            cilindro: linea.cilindro,
            origen,
            lunaVarianteId: variante?.id ?? null,
            /** Lo que hay ahora, no lo que había al vender. */
            quedan: variante?.stockActual ?? 0,
          };
        }),
      })),
    };
  }

  async pendientes(usuario: UsuarioSesion) {
    const where = {
      venta: { sedeId: usuario.sedeId },
      creadaEn: { gt: await this.vistosHasta(usuario) },
    };
    const [nuevos, ultima] = await Promise.all([
      this.prisma.ordenTrabajo.count({ where }),
      this.prisma.ordenTrabajo.findFirst({
        where,
        select,
        orderBy: [{ creadaEn: 'desc' }, { id: 'desc' }],
      }),
    ]);
    return {
      nuevos,
      ultimo: ultima && {
        ...resumen(ultima),
        lunas: ultima.lunas.map(({ linea: { ojo, esfera, cilindro } }) => ({
          ojo,
          esfera,
          cilindro,
        })),
      },
    };
  }

  async marcarVistos({ id }: UsuarioSesion, hasta: Date) {
    const ahora = new Date();
    const avisosVistosHasta = hasta < ahora ? hasta : ahora;
    await this.prisma.transaccion((tx) =>
      // Nunca retrocede, aunque lleguen dos pedidos en desorden.
      tx.usuario.updateMany({
        where: { id, avisosVistosHasta: { lt: avisosVistosHasta } },
        data: { avisosVistosHasta },
      }),
    );
  }

  private async vistosHasta({ id }: UsuarioSesion) {
    const usuario = await this.prisma.usuario.findUniqueOrThrow({
      where: { id },
      select: { avisosVistosHasta: true },
    });
    return usuario.avisosVistosHasta;
  }

  private async stockDe(sedeId: string, lineas: Linea[]) {
    if (lineas.length === 0) return new Map<string, never>();
    const variantes = await this.prisma.lunaVariante.findMany({
      where: {
        sedeId,
        OR: lineas.map((l) => ({
          calidadId: l.calidadId!,
          tipoVision: l.tipoVision!,
          esfera: l.esfera!,
          cilindro: l.cilindro!,
        })),
      },
      select: {
        id: true,
        calidadId: true,
        tipoVision: true,
        esfera: true,
        cilindro: true,
        stockActual: true,
      },
    });
    return new Map(variantes.map((v) => [claveProducto(v), v]));
  }
}

type Orden = Prisma.OrdenTrabajoGetPayload<{ select: typeof select }>;
type Linea = Orden['lunas'][number]['linea'];

const claveProducto = (
  l: Pick<Linea, 'calidadId' | 'tipoVision' | 'esfera' | 'cilindro'>,
) => `${l.calidadId}/${l.tipoVision}/${claveMedida(l)}`;

/** Todas las lunas de una orden son de la misma calidad y tipo. */
function resumen({ id, creadaEn, garantia, venta, lunas }: Orden) {
  return {
    id,
    fecha: creadaEn,
    garantia,
    anulada: venta.estado === 'ANULADA',
    venta: { id: venta.id, numero: numeroVenta(venta.numero) },
    vendedor: venta.vendedor.nombre,
    paciente: venta.paciente,
    calidad: lunas[0]?.linea.calidad?.nombre ?? '',
    tipoVision: lunas[0]?.linea.tipoVision ?? 'MONOFOCAL',
  };
}

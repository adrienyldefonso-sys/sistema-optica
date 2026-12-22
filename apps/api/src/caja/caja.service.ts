import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { paginas } from '../comun/paginas.js';
import { Prisma } from '../generated/prisma/client.js';
import { MetodoPago } from '../generated/prisma/enums.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';
import type {
  AbrirCajaDto,
  CerrarCajaDto,
  MovimientoCajaDto,
} from './caja.dto.js';

const POR_PAGINA = 30;
const nombre = { select: { nombre: true } } as const;
const include = {
  abiertaPor: nombre,
  cerradaPor: nombre,
} satisfies Prisma.CajaInclude;

@Injectable()
export class CajaService {
  constructor(private readonly prisma: PrismaService) {}

  /** La caja abierta de la sede, o `caja: null`. */
  async actual({ sedeId }: UsuarioSesion) {
    const caja = await this.prisma.caja.findFirst({
      where: { sedeId, cerradaEn: null },
      select: { id: true },
    });
    return { caja: caja && (await this.detalle(caja.id, sedeId)) };
  }

  obtener({ sedeId }: UsuarioSesion, id: string) {
    return this.detalle(id, sedeId);
  }

  async listar({ sedeId }: UsuarioSesion, pagina: number) {
    const where = { sedeId, cerradaEn: { not: null } };
    const [total, cajas] = await Promise.all([
      this.prisma.caja.count({ where }),
      this.prisma.caja.findMany({
        where,
        include,
        orderBy: { abiertaEn: 'desc' },
        skip: (pagina - 1) * POR_PAGINA,
        take: POR_PAGINA,
      }),
    ]);
    return { total, pagina, paginas: paginas(total, POR_PAGINA), cajas };
  }

  async abrir(usuario: UsuarioSesion, { montoInicial }: AbrirCajaDto) {
    const { sedeId } = usuario;
    const { id } = await this.prisma.transaccion(async (tx) => {
      await tx.$queryRaw`SELECT 1 FROM "Sede" WHERE "id" = ${sedeId} FOR UPDATE`;
      if (await tx.caja.count({ where: { sedeId, cerradaEn: null } })) {
        throw new ConflictException('La caja ya está abierta.');
      }
      return tx.caja.create({
        data: { sedeId, montoInicial, abiertaPorId: usuario.id },
      });
    });
    return this.detalle(id, sedeId);
  }

  async mover(usuario: UsuarioSesion, datos: MovimientoCajaDto) {
    const { sedeId } = usuario;
    const cajaId = await this.prisma.transaccion(async (tx) => {
      const id = await this.exigirAbierta(tx, sedeId);
      if (datos.tipo === 'EGRESO') {
        await this.exigirEfectivo(tx, id, datos.monto);
      }
      await tx.movimientoCaja.create({
        data: { ...datos, cajaId: id, usuarioId: usuario.id },
      });
      return id;
    });
    return this.detalle(cajaId, sedeId);
  }

  async cerrar(
    usuario: UsuarioSesion,
    { montoArqueo, observaciones }: CerrarCajaDto,
  ) {
    const { sedeId } = usuario;
    const cajaId = await this.prisma.transaccion(async (tx) => {
      const id = await this.exigirAbierta(tx, sedeId);
      const { efectivo } = await this.totales(tx, id);
      if (!efectivo.equals(montoArqueo) && !observaciones) {
        throw new BadRequestException(
          `Debe haber S/ ${efectivo.toFixed(2)} en efectivo: vuelve a contar, o explica la diferencia en las observaciones.`,
        );
      }
      await tx.caja.update({
        where: { id },
        data: {
          montoEsperado: efectivo,
          montoArqueo,
          observaciones,
          cerradaPorId: usuario.id,
          cerradaEn: new Date(),
        },
      });
      return id;
    });
    return this.detalle(cajaId, sedeId);
  }

  /** Id de la caja abierta. La bloquea: nadie la cierra mientras se cobra. */
  async exigirAbierta(tx: Tx, sedeId: string) {
    const [caja] = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Caja"
      WHERE "sedeId" = ${sedeId} AND "cerradaEn" IS NULL FOR UPDATE`;
    if (!caja) {
      throw new ConflictException(
        'La caja está cerrada: ábrela para registrar dinero.',
      );
    }
    return caja.id;
  }

  /** Para que lo que sale no supere el efectivo que hay. */
  async exigirEfectivo(tx: Tx, cajaId: string, monto: Prisma.Decimal | number) {
    const { efectivo } = await this.totales(tx, cajaId);
    if (efectivo.lessThan(monto)) {
      throw new ConflictException(
        `En la caja solo hay S/ ${efectivo.toFixed(2)} en efectivo.`,
      );
    }
  }

  private async detalle(id: string, sedeId: string) {
    const caja = await this.prisma.caja.findUniqueOrThrow({
      where: { id, sedeId },
      include: {
        ...include,
        movimientos: {
          include: { usuario: nombre },
          orderBy: { fecha: 'desc' },
        },
        pagos: {
          include: {
            usuario: nombre,
            venta: {
              select: {
                id: true,
                numero: true,
                paciente: { select: { nombres: true, apellidos: true } },
              },
            },
          },
          orderBy: { fecha: 'desc' },
        },
      },
    });
    return { ...caja, totales: await this.totales(this.prisma, id) };
  }

  /** Lo cobrado por método, y el efectivo que debe haber en la caja. */
  private async totales(tx: Tx, id: string) {
    const caja = await tx.caja.findUniqueOrThrow({
      where: { id },
      select: { montoInicial: true },
    });
    const pagos = await tx.pago.groupBy({
      by: ['metodo'],
      where: { cajaId: id },
      _sum: { monto: true },
    });
    const movimientos = await tx.movimientoCaja.groupBy({
      by: ['tipo'],
      where: { cajaId: id },
      _sum: { monto: true },
    });
    const cero = new Prisma.Decimal(0);
    const metodos = Object.values(MetodoPago).map((metodo) => ({
      metodo,
      monto: pagos.find((p) => p.metodo === metodo)?._sum.monto ?? cero,
    }));
    const de = (tipo: 'INGRESO' | 'EGRESO') =>
      movimientos.find((m) => m.tipo === tipo)?._sum.monto ?? cero;
    const [ingresos, egresos] = [de('INGRESO'), de('EGRESO')];
    return {
      metodos,
      ingresos,
      egresos,
      efectivo: caja.montoInicial
        .plus(metodos.find((m) => m.metodo === 'EFECTIVO')!.monto)
        .plus(ingresos)
        .minus(egresos),
    };
  }
}

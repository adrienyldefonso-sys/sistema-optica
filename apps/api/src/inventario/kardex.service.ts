import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { aFecha, hoyEnLima } from '../comun/fechas.js';
import { Prisma } from '../generated/prisma/client.js';
import type { TipoMovimiento, TipoVision } from '../generated/prisma/enums.js';
import type { Tx } from '../prisma/prisma.service.js';
import { type Monto, nuevoCostoPromedio } from './costo-promedio.js';
import { claveMedida, type Medida, textoMedida } from './medidas.js';

export type MovimientoLuna = {
  lunaVarianteId: string;
  tipo: TipoMovimiento;
  /** Positivo entra, negativo sale. */
  cantidad: number;
  /** Solo para lo que entra con costo propio; el resto va al costo promedio. */
  costoUnitario?: Monto;
  motivo?: string;
  documento?: string;
  proveedorId?: string;
};

export type MovimientoArticulo = Omit<MovimientoLuna, 'lunaVarianteId'> & {
  articuloId: string;
  /** Al ingresar un artículo que se lleva por lote. Se crea si no existe. */
  lote?: { codigo: string; vence: Date };
  /** Un lote ya registrado. Sin él, lo que sale se toma del que vence primero. */
  loteId?: string;
};

/**
 * Único lugar que cambia el stock de lunas y artículos. Otros módulos (ventas, órdenes) lo
 * llaman dentro de su propia `prisma.transaccion()`, para que el descuento y la
 * venta se confirmen o se deshagan juntos.
 */
@Injectable()
export class KardexService {
  constructor(
    private readonly contexto: AuthenticationContext<UsuarioSesion>,
  ) {}

  /**
   * Registra los movimientos y actualiza stock y costo promedio. Si alguna luna
   * no alcanza responde 409, y la transacción entera se deshace.
   */
  async registrar(tx: Tx, movimientos: MovimientoLuna[]) {
    const usuarioId = this.contexto.requireUser().id;
    const ids = [...new Set(movimientos.map((m) => m.lunaVarianteId))].sort();
    if (ids.length === 0) return;

    // Bloquea las lunas, siempre en el mismo orden: dos ventas simultáneas de la
    // última unidad se atienden una tras otra y no se bloquean mutuamente.
    await tx.$queryRaw`
      SELECT "id" FROM "LunaVariante" WHERE "id" IN (${Prisma.join(ids)})
      ORDER BY "id" FOR UPDATE`;
    const variantes = new Map(
      (
        await tx.lunaVariante.findMany({
          where: { id: { in: ids } },
          include: { calidad: { select: { nombre: true } } },
        })
      ).map((v) => [v.id, v]),
    );

    const filas = movimientos.map(({ costoUnitario, ...movimiento }) => {
      const variante = variantes.get(movimiento.lunaVarianteId);
      if (!variante) throw new ConflictException('La luna ya no existe');
      const { stockActual, costoPromedio } = variante;
      const saldo = stockActual + movimiento.cantidad;
      if (saldo < 0) {
        const medida = textoMedida({
          esfera: Number(variante.esfera),
          cilindro: Number(variante.cilindro),
        });
        throw new ConflictException(
          `No alcanza el stock de ${variante.calidad.nombre} ${medida}: hay ${stockActual} y se necesitan ${-movimiento.cantidad}`,
        );
      }
      if (movimiento.cantidad > 0 && costoUnitario !== undefined) {
        variante.costoPromedio = nuevoCostoPromedio(
          stockActual,
          costoPromedio,
          movimiento.cantidad,
          costoUnitario,
        );
      }
      variante.stockActual = saldo;
      return {
        ...movimiento,
        usuarioId,
        saldo,
        costoUnitario: costoUnitario ?? costoPromedio,
      };
    });

    await tx.movimientoInventario.createMany({ data: filas });
    // Una sola sentencia: una compra o un conteo puede tocar cientos de medidas.
    const finales = [...variantes.values()];
    await tx.$executeRaw`
      UPDATE "LunaVariante" v
      SET "stockActual" = f.stock, "costoPromedio" = f.costo
      FROM unnest(
        ${finales.map((v) => v.id)}::text[],
        ${finales.map((v) => v.stockActual)}::int[],
        ${finales.map((v) => v.costoPromedio.toString())}::numeric[]
      ) AS f(id, stock, costo)
      WHERE v."id" = f.id`;
  }

  /**
   * Lo mismo que `registrar`, para monturas, accesorios y lentes de contacto. Una
   * venta nunca toma unidades de un lote vencido.
   */
  async registrarArticulos(tx: Tx, movimientos: MovimientoArticulo[]) {
    const usuarioId = this.contexto.requireUser().id;
    const ids = [...new Set(movimientos.map((m) => m.articuloId))].sort();
    if (ids.length === 0) return;
    await tx.$queryRaw`
      SELECT "id" FROM "Articulo" WHERE "id" IN (${Prisma.join(ids)})
      ORDER BY "id" FOR UPDATE`;
    const articulos = new Map(
      (
        await tx.articulo.findMany({
          where: { id: { in: ids } },
          include: {
            lotes: { orderBy: [{ vence: 'asc' }, { codigo: 'asc' }] },
          },
        })
      ).map((a) => [a.id, a]),
    );

    const filas: Prisma.MovimientoInventarioCreateManyInput[] = [];
    for (const { lote, loteId, costoUnitario, ...movimiento } of movimientos) {
      const { cantidad, tipo } = movimiento;
      const articulo = articulos.get(movimiento.articuloId);
      if (!articulo) throw new ConflictException('El artículo ya no existe');
      const nombre = `${articulo.marca} ${articulo.modelo}`;
      const falta = (hay: number, donde = '') =>
        new ConflictException(
          `No alcanza el stock de ${nombre}${donde}: hay ${hay} y se necesitan ${-cantidad}`,
        );
      if (articulo.stock + cantidad < 0) throw falta(articulo.stock);
      const costo = costoUnitario ?? articulo.costoPromedio;
      if (cantidad > 0 && costoUnitario !== undefined) {
        articulo.costoPromedio = nuevoCostoPromedio(
          articulo.stock,
          articulo.costoPromedio,
          cantidad,
          costoUnitario,
        );
      }

      // Cuánto entra o sale de cada lote; sin lotes, un solo movimiento.
      const partes: { loteId?: string; cantidad: number }[] = [];
      if (!articulo.porLote) {
        partes.push({ cantidad });
      } else if (lote || loteId) {
        let elegido = articulo.lotes.find((l) =>
          loteId ? l.id === loteId : l.codigo === lote!.codigo,
        );
        if (!elegido) {
          if (!lote) throw new ConflictException('El lote ya no existe');
          elegido = await tx.lote.create({
            data: { ...lote, articuloId: articulo.id },
          });
          articulo.lotes.push(elegido);
        }
        if (lote && elegido.vence.getTime() !== lote.vence.getTime()) {
          throw new ConflictException(
            `El lote ${lote.codigo} de ${nombre} ya está registrado con otra fecha de vencimiento`,
          );
        }
        if (elegido.stock + cantidad < 0) {
          throw falta(elegido.stock, `, lote ${elegido.codigo}`);
        }
        elegido.stock += cantidad;
        partes.push({ loteId: elegido.id, cantidad });
      } else if (cantidad > 0) {
        throw new BadRequestException(
          `${nombre} se lleva por lote: indica el lote y su vencimiento`,
        );
      } else {
        const alCliente = tipo === 'VENTA' || tipo === 'GARANTIA';
        const hoy = aFecha(hoyEnLima());
        const disponibles = articulo.lotes.filter(
          (l) => l.stock > 0 && (!alCliente || l.vence >= hoy),
        );
        let resta = -cantidad;
        for (const l of disponibles) {
          const toma = Math.min(l.stock, resta);
          if (toma === 0) break;
          l.stock -= toma;
          resta -= toma;
          partes.push({ loteId: l.id, cantidad: -toma });
        }
        if (resta > 0) throw falta(-cantidad - resta, ' sin vencer');
      }

      for (const parte of partes) {
        articulo.stock += parte.cantidad;
        filas.push({
          ...movimiento,
          ...parte,
          usuarioId,
          saldo: articulo.stock,
          costoUnitario: costo,
        });
      }
    }

    await tx.movimientoInventario.createMany({ data: filas });
    const finales = [...articulos.values()];
    const lotes = finales.flatMap((a) => a.lotes);
    await tx.$executeRaw`
      UPDATE "Articulo" a SET "stock" = f.stock, "costoPromedio" = f.costo
      FROM unnest(
        ${finales.map((a) => a.id)}::text[],
        ${finales.map((a) => a.stock)}::int[],
        ${finales.map((a) => a.costoPromedio.toString())}::numeric[]
      ) AS f(id, stock, costo)
      WHERE a."id" = f.id`;
    await tx.$executeRaw`
      UPDATE "Lote" l SET "stock" = f.stock
      FROM unnest(
        ${lotes.map((l) => l.id)}::text[],
        ${lotes.map((l) => l.stock)}::int[]
      ) AS f(id, stock)
      WHERE l."id" = f.id AND l."stock" <> f.stock`;
  }

  /**
   * Devuelve el id de cada medida por su `claveMedida`, y crea las que falten.
   * Las medidas deben venir con cilindro negativo o cero.
   */
  async asegurarVariantes(
    tx: Tx,
    producto: { sedeId: string; calidadId: string; tipoVision: TipoVision },
    medidas: Medida[],
  ) {
    const orden = [...medidas].sort(
      (a, b) => a.esfera - b.esfera || a.cilindro - b.cilindro,
    );
    await tx.lunaVariante.createMany({
      data: orden.map(({ esfera, cilindro }) => ({
        ...producto,
        esfera,
        cilindro,
      })),
      skipDuplicates: true,
    });
    const variantes = await tx.lunaVariante.findMany({
      where: producto,
      select: { id: true, esfera: true, cilindro: true },
    });
    return new Map(variantes.map((v) => [claveMedida(v), v.id]));
  }
}

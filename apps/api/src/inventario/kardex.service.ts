import { ConflictException, Injectable } from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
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

/**
 * Único lugar que cambia el stock de lunas. Otros módulos (ventas, órdenes) lo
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

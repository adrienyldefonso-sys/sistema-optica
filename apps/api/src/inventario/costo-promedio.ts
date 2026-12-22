import { Prisma } from '../generated/prisma/client.js';

export type Monto = Prisma.Decimal | number | string;

/** Costo promedio ponderado después de que entran `cantidad` unidades a `costo`. */
export function nuevoCostoPromedio(
  stock: number,
  promedio: Monto,
  cantidad: number,
  costo: Monto,
) {
  return new Prisma.Decimal(promedio)
    .times(stock)
    .plus(new Prisma.Decimal(costo).times(cantidad))
    .dividedBy(stock + cantidad)
    .toDecimalPlaces(4);
}

import { BadRequestException } from '@nestjs/common';
import type { PrecioLuna, Receta } from '../generated/prisma/client.js';
import type { Ojo, TipoVision } from '../generated/prisma/enums.js';

/** Con qué parte de la receta se hace un monofocal: la de lejos, o la de cerca sumando la adición. */
export type Uso = 'LEJOS' | 'CERCA';

export type LunaPedida = {
  ojo: Ojo;
  esfera: number;
  cilindro: number;
  eje: number | null;
  adicion: number | null;
  /** Se fabrica a medida: el stock solo tiene monofocales sin prisma. */
  soloLaboratorio: boolean;
};

/** La luna que pide la receta para un ojo. */
export function lunaDeReceta(
  receta: Receta,
  ojo: Ojo,
  tipoVision: TipoVision,
  uso: Uso,
): LunaPedida {
  const lado = ojo === 'OD' ? 'od' : 'oi';
  const adicion = receta[`${lado}Adicion`]?.toNumber() ?? null;
  const monofocal = tipoVision === 'MONOFOCAL';
  if (adicion === null && (!monofocal || uso === 'CERCA')) {
    throw new BadRequestException(
      'La receta no tiene adición: solo sirve para lunas monofocales de lejos.',
    );
  }
  const deCerca = monofocal && uso === 'CERCA' ? adicion! : 0;
  return {
    ojo,
    esfera: receta[`${lado}Esfera`].toNumber() + deCerca,
    cilindro: receta[`${lado}Cilindro`].toNumber(),
    eje: receta[`${lado}Eje`],
    adicion: monofocal ? null : adicion,
    soloLaboratorio:
      !monofocal || (receta[`${lado}Prisma`]?.toNumber() ?? 0) > 0,
  };
}

/** El menor precio de la lista entre los tramos que cubren la medida. */
export function precioDeLista(
  precios: PrecioLuna[],
  { esfera, cilindro }: { esfera: number; cilindro: number },
) {
  const cubren = precios
    .filter(
      (p) =>
        Math.abs(esfera) <= p.esferaHasta.toNumber() &&
        Math.abs(cilindro) <= p.cilindroHasta.toNumber(),
    )
    .sort((a, b) => a.precio.comparedTo(b.precio));
  return cubren[0]?.precio ?? null;
}

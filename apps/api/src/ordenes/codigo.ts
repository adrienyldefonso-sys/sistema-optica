import { randomInt } from 'node:crypto';

// Sin 0, O, 1 ni I, que se confunden al dictarlos.
const LETRAS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/** Código al azar para que el cliente consulte su pedido sin que se pueda adivinar otro. */
export function nuevoCodigo() {
  const azar = Array.from({ length: 8 }, () => LETRAS[randomInt(32)]).join('');
  return `AV-${azar.slice(0, 4)}-${azar.slice(4)}`;
}

/** Cómo se nombra una venta en pantalla, en el kardex y en los impresos. */
export const numeroVenta = (numero: number) =>
  `V-${String(numero).padStart(6, '0')}`;

/** El número que alguien escribió en un buscador: «V-000012», «v12» o «12». */
export const leerNumeroVenta = (texto: string) => {
  const cifras = /^v?-?0*(\d{1,9})$/i.exec(texto.trim())?.[1];
  return cifras === undefined ? null : Number(cifras);
};

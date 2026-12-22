import { Prisma } from '../generated/prisma/client.js';

const { Decimal } = Prisma;
type Decimal = Prisma.Decimal;
type Monto = Prisma.Decimal | number | string;

export const IGV = 0.18;

/** Una línea ya con su parte del descuento de la venta. Importes en soles, como texto. */
export type LineaComprobante = {
  descripcion: string;
  cantidad: number;
  /** Con IGV. */
  importe: string;
  /** Sin IGV. */
  valor: string;
  igv: string;
};

/** Los precios de la óptica ya incluyen el IGV: aquí se separa. */
export function separarIgv(total: Monto) {
  const conIgv = new Decimal(total);
  const gravada = conIgv.dividedBy(1 + IGV).toDecimalPlaces(2);
  return { gravada, igv: conIgv.minus(gravada) };
}

/** Reparte `total` en proporción a los pesos, en céntimos exactos. */
export function repartir(total: Monto, pesos: Monto[]): Decimal[] {
  const entero = new Decimal(total);
  const suma = pesos.reduce<Decimal>((s, p) => s.plus(p), new Decimal(0));
  let acumulado = new Decimal(0);
  let asignado = new Decimal(0);
  return pesos.map((peso) => {
    acumulado = acumulado.plus(peso);
    // Redondear lo acumulado, y no cada parte, hace que la suma sea exacta.
    const hasta = suma.isZero()
      ? new Decimal(0)
      : entero.times(acumulado).dividedBy(suma).toDecimalPlaces(2);
    const parte = hasta.minus(asignado);
    asignado = hasta;
    return parte;
  });
}

/** Las líneas de un comprobante por `total`, según lo que pesa cada producto. */
export function armarLineas(
  productos: { descripcion: string; cantidad: number; importe: Monto }[],
  total: Monto,
): LineaComprobante[] {
  const importes = repartir(
    total,
    productos.map((p) => p.importe),
  );
  const valores = repartir(separarIgv(total).gravada, importes);
  return productos.map(({ descripcion, cantidad }, i) => ({
    descripcion,
    cantidad,
    importe: importes[i].toFixed(2),
    valor: valores[i].toFixed(2),
    igv: importes[i].minus(valores[i]).toFixed(2),
  }));
}

const UNIDADES =
  'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(
    ' ',
  );
const DECENAS =
  '- - - treinta cuarenta cincuenta sesenta setenta ochenta noventa'.split(' ');
const CENTENAS =
  '- ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos'.split(
    ' ',
  );

function enLetras(n: number): string {
  if (n < 30) return UNIDADES[n];
  if (n < 100) {
    const resto = n % 10;
    return DECENAS[Math.floor(n / 10)] + (resto ? ` y ${UNIDADES[resto]}` : '');
  }
  if (n === 100) return 'cien';
  if (n < 1000) {
    const resto = n % 100;
    return CENTENAS[Math.floor(n / 100)] + (resto ? ` ${enLetras(resto)}` : '');
  }
  const grupo = n < 1_000_000 ? 1000 : 1_000_000;
  const [cuantos, resto] = [Math.floor(n / grupo), n % grupo];
  const cabeza =
    grupo === 1000
      ? cuantos === 1
        ? 'mil'
        : `${apocopar(enLetras(cuantos))} mil`
      : cuantos === 1
        ? 'un millón'
        : `${apocopar(enLetras(cuantos))} millones`;
  return cabeza + (resto ? ` ${enLetras(resto)}` : '');
}

/** «Veintiuno» delante de un sustantivo es «veintiún». */
const apocopar = (texto: string) =>
  texto.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un');

/** El importe en letras que exige el comprobante: «Ciento veinte con 50/100 soles». */
export function montoEnLetras(monto: Monto) {
  const [entero, centimos] = new Decimal(monto).toFixed(2).split('.');
  const letras = enLetras(Number(entero));
  return `${letras[0].toUpperCase()}${letras.slice(1)} con ${centimos}/100 soles`;
}

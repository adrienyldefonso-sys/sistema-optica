import { z } from 'zod';

export type Medida = { esfera: number; cilindro: number };

/**
 * Lleva la medida a cilindro negativo, como se guarda el stock. +1.00 cil +0.50
 * y +1.50 cil -0.50 son la misma luna (solo gira el eje 90°).
 */
export function aCilindroNegativo<T extends Medida>(medida: T): T {
  const { esfera, cilindro } = medida;
  return cilindro > 0
    ? { ...medida, esfera: esfera + cilindro || 0, cilindro: -cilindro }
    : { ...medida, esfera: esfera || 0, cilindro: cilindro || 0 };
}

const conSigno = (n: number) => (n > 0 ? '+' : '') + n.toFixed(2);

export const textoMedida = ({ esfera, cilindro }: Medida) =>
  `esf ${conSigno(esfera)} cil ${conSigno(cilindro)}`;

/** Identifica una medida dentro de una calidad y tipo. */
export const claveMedida = (m: { esfera: unknown; cilindro: unknown }) =>
  `${Number(m.esfera)}/${Number(m.cilindro)}`;

/** Los valores de la consulta llegan como texto; los del cuerpo, como número. */
const dioptria = (numero: z.ZodNumber | z.ZodCoercedNumber, limite: number) =>
  numero
    .min(-limite)
    .max(limite)
    .multipleOf(0.25, 'Las medidas van en pasos de 0.25');

export const esferaSchema = dioptria(z.number(), 30);
export const cilindroSchema = dioptria(z.number(), 10);
export const esferaConsulta = dioptria(z.coerce.number(), 30);
export const cilindroConsulta = dioptria(z.coerce.number(), 10);

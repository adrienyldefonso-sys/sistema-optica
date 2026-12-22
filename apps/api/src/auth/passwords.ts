import { hash, verify } from '@node-rs/argon2';
import { z } from 'zod';

export const nuevaPassword = z.string().min(10).max(128);

/** argon2id con los parámetros recomendados por OWASP, que la librería trae por defecto. */
export const cifrarPassword = (password: string) => hash(password);

let hashFicticio: Promise<string> | undefined;

/**
 * Sin hash (correo desconocido) compara igual contra uno ficticio, para que el
 * tiempo de respuesta no revele qué correos existen.
 */
export async function verificarPassword(password: string, guardado?: string) {
  hashFicticio ??= hash('sin-usuario');
  const coincide = await verify(guardado ?? (await hashFicticio), password);
  return coincide && guardado !== undefined;
}

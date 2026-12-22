import { z } from 'zod';
import { CategoriaArchivo } from '../generated/prisma/enums.js';

export const TAMANO_MAXIMO = 8 * 1024 * 1024;

export const archivoSchema = z.object({
  categoria: z.enum(CategoriaArchivo),
});
export type ArchivoDto = z.output<typeof archivoSchema>;

/**
 * Tipo real del archivo por sus primeros bytes; `null` si no se admite. Nunca se
 * confía en lo que declara el navegador: el archivo se vuelve a servir después.
 */
export function tipoDe(contenido: Uint8Array): string | null {
  const texto = Buffer.from(contenido.subarray(0, 12)).toString('latin1');
  if (texto.startsWith('%PDF-')) return 'application/pdf';
  if (texto.startsWith('\xff\xd8\xff')) return 'image/jpeg';
  if (texto.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
  if (texto.startsWith('RIFF') && texto.endsWith('WEBP')) return 'image/webp';
  return null;
}

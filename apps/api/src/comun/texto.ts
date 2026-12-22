import { z } from 'zod';

/** Texto que se puede dejar en blanco: vacío se guarda como `null`. */
export const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);

export const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

/** Palabras de una búsqueda, normalizadas y sin los comodines de LIKE. */
export const palabras = (busqueda: string) =>
  normalizar(busqueda)
    .replace(/[%_\\]/g, ' ')
    .split(' ')
    .filter(Boolean);

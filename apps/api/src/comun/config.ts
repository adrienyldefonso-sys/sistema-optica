import 'dotenv/config';
import { z } from 'zod';

const esquema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32, 'Debe tener al menos 32 caracteres'),
  PORT: z.coerce.number().int().default(4000),
  WEB_ORIGIN: z.string().default('http://localhost:3000'),
  /** Único modo disponible: arma los recordatorios sin enviar nada. */
  RECORDATORIOS_MODO: z.enum(['prueba']).default('prueba'),
  NODE_ENV: z.string().default('development'),
});

export type Config = z.infer<typeof esquema>;

/** Lee el entorno y falla al arrancar si falta algo, en vez de en la primera petición. */
export function leerConfig(): Config {
  const resultado = esquema.safeParse(process.env);
  if (!resultado.success) {
    throw new Error(
      `Configuración inválida (revisa apps/api/.env):\n${z.prettifyError(resultado.error)}`,
    );
  }
  return resultado.data;
}

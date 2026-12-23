import { z } from 'zod';
import { correo } from '../auth/auth.dto.js';
import { textoOpcional } from '../comun/texto.js';

const telefono = z
  .string()
  .nullish()
  .transform((v) => v?.replace(/[\s()-]/g, '') || null)
  .refine((v) => v === null || /^\+?\d{6,15}$/.test(v), {
    message: 'El teléfono tiene de 6 a 15 dígitos.',
  });

/** Solo https: estas direcciones se publican como enlaces. */
const enlace = z
  .union([
    z.literal('').transform(() => null),
    z.url({
      protocol: /^https$/,
      message: 'Escribe el enlace completo, con https://.',
    }),
  ])
  .nullish()
  .transform((v) => v ?? null);

export const configuracionSchema = z.object({
  telefono,
  whatsapp: telefono,
  email: z
    .union([z.literal('').transform(() => null), correo])
    .nullish()
    .transform((v) => v ?? null),
  horario: textoOpcional(200),
  facebook: enlace,
  instagram: enlace,
  tiktok: enlace,
  mapa: enlace,
  marcas: z
    .array(z.string().trim().min(1).max(60))
    .max(60)
    .transform((marcas) => [...new Set(marcas)]),
  duracionCita: z.int().min(10).max(120),
  mostrarPrecios: z.boolean(),
});
export type ConfiguracionDto = z.output<typeof configuracionSchema>;

/** `AV-XXXX-XXXX`; se acepta en minúsculas y sin guiones ni espacios. */
export const codigoSchema = z
  .string()
  .transform((v) => v.toUpperCase().replace(/[^A-Z0-9]/g, ''))
  .refine((v) => /^AV[A-Z0-9]{8}$/.test(v), {
    message: 'El código tiene la forma AV-XXXX-XXXX.',
  })
  .transform((v) => `AV-${v.slice(2, 6)}-${v.slice(6)}`);

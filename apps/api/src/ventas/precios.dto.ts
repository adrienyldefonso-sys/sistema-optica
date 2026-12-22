import { z } from 'zod';
import { Rol, TipoVision } from '../generated/prisma/enums.js';

const precio = z.number().min(0).max(100_000).multipleOf(0.01);
const graduacion = (max: number) =>
  z
    .number()
    .min(0)
    .max(max)
    .multipleOf(0.25, 'Las medidas van en pasos de 0.25');

export const precioLunaSchema = z.object({
  calidadId: z.uuid(),
  tipoVision: z.enum(TipoVision),
  esferaHasta: graduacion(30),
  cilindroHasta: graduacion(10),
  precio: precio.min(0.01),
});
export type PrecioLunaDto = z.output<typeof precioLunaSchema>;

export const servicioSchema = z.object({
  nombre: z.string().trim().min(2).max(80),
  precio,
  activo: z.boolean().default(true),
});
export type ServicioDto = z.output<typeof servicioSchema>;

export const limiteSchema = z.object({
  rol: z.enum(Rol),
  porcentaje: z.number().min(0).max(100).multipleOf(0.01),
});
export type LimiteDto = z.output<typeof limiteSchema>;

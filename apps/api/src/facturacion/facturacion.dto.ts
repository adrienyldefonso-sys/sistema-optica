import { z } from 'zod';
import { paginaSchema } from '../comun/paginas.js';
import { textoOpcional } from '../comun/texto.js';
import { EstadoComprobante } from '../generated/prisma/enums.js';
import { rucValido } from '../proveedores/ruc.js';

export const POR_PAGINA = 30;

const ruc = z
  .string()
  .trim()
  .refine(rucValido, 'El RUC no es válido: revisa sus 11 dígitos.');

export const datosFiscalesSchema = z.object({
  ruc,
  razonSocial: z.string().trim().min(2).max(160),
  nombreComercial: textoOpcional(160),
  direccion: z.string().trim().min(5).max(200),
  ubigeo: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'El ubigeo tiene 6 dígitos.'),
});
export type DatosFiscalesDto = z.infer<typeof datosFiscalesSchema>;

const nombre = z
  .string()
  .trim()
  .min(2, 'Escribe el nombre o la razón social del cliente.')
  .max(160);

/** Los códigos de documento son los del catálogo 06 de SUNAT. */
const clienteBoleta = z.discriminatedUnion('documento', [
  z.object({ documento: z.literal('0') }),
  z.object({
    documento: z.literal('1'),
    numero: z
      .string()
      .trim()
      .regex(/^\d{8}$/, 'El DNI tiene 8 dígitos.'),
    nombre,
  }),
  z.object({
    documento: z.enum(['4', '7']),
    numero: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9]{6,12}$/, 'Revisa el número de documento.'),
    nombre,
  }),
]);

export const emitirSchema = z.discriminatedUnion('tipo', [
  z.object({
    tipo: z.literal('BOLETA'),
    ventaId: z.uuid(),
    cliente: clienteBoleta,
  }),
  z.object({
    tipo: z.literal('FACTURA'),
    ventaId: z.uuid(),
    cliente: z.object({
      numero: ruc,
      nombre,
      direccion: z
        .string()
        .trim()
        .min(5, 'Una factura lleva la dirección fiscal del cliente.')
        .max(200),
    }),
  }),
]);
export type EmitirDto = z.infer<typeof emitirSchema>;

export const ventaSchema = z.object({ ventaId: z.uuid() });
export type VentaDto = z.infer<typeof ventaSchema>;

/** `anular`: por error en los datos. Si no, la nota cubre lo devuelto en la venta. */
export const notaSchema = z.object({ anular: z.boolean().default(false) });
export type NotaDto = z.infer<typeof notaSchema>;

export const filtrosComprobantesSchema = z.object({
  estado: z.enum(EstadoComprobante).optional(),
  /** Número (B001-15), documento o nombre del cliente. */
  buscar: z.string().trim().max(100).default(''),
  pagina: paginaSchema,
});
export type FiltrosComprobantesDto = z.infer<typeof filtrosComprobantesSchema>;

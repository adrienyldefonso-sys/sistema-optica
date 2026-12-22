import { z } from 'zod';
import { correo } from '../auth/auth.dto.js';
import { hoyEnLima } from '../comun/fechas.js';
import { textoOpcional } from '../comun/texto.js';
import { EstadoCita } from '../generated/prisma/enums.js';

/** Se guarda sin espacios ni guiones, como en la ficha del paciente. */
const telefono = z
  .string()
  .transform((v) => v.replace(/[\s()-]/g, ''))
  .refine((v) => /^\+?\d{6,15}$/.test(v), {
    message: 'El teléfono tiene de 6 a 15 dígitos.',
  });
const correoOpcional = z
  .union([z.literal('').transform(() => null), correo])
  .nullish()
  .transform((v) => v ?? null);
const instante = z.iso
  .datetime({ offset: true })
  .transform((v) => new Date(v))
  .refine((v) => v.getTime() % 60_000 === 0, {
    message: 'La hora va en minutos completos.',
  });

const contacto = z.object({
  nombre: z.string().trim().min(3).max(160),
  telefono,
  email: correoOpcional,
  motivo: textoOpcional(300),
});

export const citaSchema = contacto.extend({
  optometristaId: z.uuid(),
  pacienteId: z.uuid().nullish().default(null),
  inicio: instante,
  duracion: z.int().min(10).max(240),
  notas: textoOpcional(500),
});
export type CitaDto = z.output<typeof citaSchema>;

export const estadoCitaSchema = z.object({
  estado: z.enum(EstadoCita).exclude(['SOLICITADA']),
});
export type EstadoCitaDto = z.output<typeof estadoCitaSchema>;

export const reservaSchema = contacto.extend({
  inicio: instante,
  consentimiento: z.literal(true, {
    message: 'Para reservar necesitamos tu autorización de uso de datos.',
  }),
});
export type ReservaDto = z.output<typeof reservaSchema>;

export const diaSchema = z.object({
  dia: z.iso.date().default(() => hoyEnLima()),
});
export type DiaDto = z.output<typeof diaSchema>;

export const citasDePacienteSchema = z.object({ pacienteId: z.uuid() });
export type CitasDePacienteDto = z.output<typeof citasDePacienteSchema>;

const MINUTOS_DIA = 24 * 60;
export const horarioSchema = z.object({
  tramos: z
    .array(
      z
        .object({
          diaSemana: z.int().min(0).max(6),
          desde: z.int().min(0).max(MINUTOS_DIA),
          hasta: z.int().min(0).max(MINUTOS_DIA),
        })
        .refine((t) => t.desde < t.hasta, {
          message: 'La hora de inicio debe ser anterior a la de fin.',
        }),
    )
    .max(28)
    .refine(
      (tramos) =>
        !tramos.some((a, i) =>
          tramos.some(
            (b, j) =>
              i < j &&
              a.diaSemana === b.diaSemana &&
              a.desde < b.hasta &&
              b.desde < a.hasta,
          ),
        ),
      { message: 'Hay dos tramos del mismo día que se cruzan.' },
    ),
});
export type HorarioDto = z.output<typeof horarioSchema>;

export const bloqueoSchema = z
  .object({
    optometristaId: z.uuid(),
    desde: z.iso.date(),
    hasta: z.iso.date(),
    motivo: textoOpcional(120),
  })
  .refine((b) => b.desde <= b.hasta, {
    message: 'El primer día debe ser anterior o igual al último.',
  });
export type BloqueoDto = z.output<typeof bloqueoSchema>;

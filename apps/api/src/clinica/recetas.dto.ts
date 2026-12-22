import { z } from 'zod';
import { hoyEnLima } from '../comun/fechas.js';
import { textoOpcional } from '../comun/texto.js';
import { BasePrisma, TipoVision } from '../generated/prisma/enums.js';

/** Número dentro de un rango y en pasos fijos. Los pasos son exactos en binario. */
const medida = (nombre: string, min: number, max: number, paso: number) => {
  const message = `${nombre}: debe ir de ${min} a ${max}, en pasos de ${paso}.`;
  return z
    .number({ error: message })
    .refine((v) => v >= min && v <= max && Number.isInteger(v / paso), {
      message,
    });
};
const opcional = <T extends z.ZodType>(esquema: T) =>
  esquema.nullish().transform((v) => v ?? null);

const ojo = (nombre: 'OD' | 'OI') =>
  z
    .object({
      esfera: medida(`Esfera ${nombre}`, -30, 30, 0.25),
      cilindro: medida(`Cilindro ${nombre}`, -10, 10, 0.25).refine(
        (v) => v <= 0,
        {
          message: `Cilindro ${nombre}: escríbelo en negativo. Si la receta viene en positivo, transponla.`,
        },
      ),
      eje: opcional(medida(`Eje ${nombre}`, 0, 180, 1)),
      adicion: opcional(medida(`Adición ${nombre}`, 0.25, 4, 0.25)),
      prisma: opcional(medida(`Prisma ${nombre}`, 0.25, 20, 0.25)),
      base: opcional(z.enum(BasePrisma)),
      agudeza: textoOpcional(20),
    })
    .superRefine(({ cilindro, eje, prisma, base }, ctx) => {
      if (cilindro !== 0 && eje === null) {
        ctx.addIssue({
          code: 'custom',
          path: ['eje'],
          message: `Eje ${nombre}: es obligatorio cuando hay cilindro.`,
        });
      }
      if ((prisma === null) !== (base === null)) {
        ctx.addIssue({
          code: 'custom',
          path: ['base'],
          message: `Prisma ${nombre}: indica la potencia y la base.`,
        });
      }
    })
    // Sin cilindro el eje no significa nada; `|| 0` evita guardar -0.
    .transform((v) => ({
      ...v,
      esfera: v.esfera || 0,
      cilindro: v.cilindro || 0,
      eje: v.cilindro === 0 ? null : v.eje,
    }));

export const recetaSchema = z
  .object({
    od: ojo('OD'),
    oi: ojo('OI'),
    tipoVision: z.enum(TipoVision, { error: 'Elige el tipo de visión.' }),
    dipLejos: opcional(medida('DIP de lejos', 40, 80, 0.5)),
    dipCerca: opcional(medida('DIP de cerca', 40, 80, 0.5)),
    alturaMontaje: opcional(medida('Altura de montaje', 8, 40, 0.5)),
    fecha: z.iso.date().optional(),
    vence: z.iso.date().optional(),
    externa: z.boolean().default(false),
    especialistaExterno: textoOpcional(120),
    // Debe caber en la hoja impresa: hasta 600 caracteres, sin saltos de línea.
    observaciones: textoOpcional(600).transform(
      (v) => v?.replace(/\s+/g, ' ') ?? null,
    ),
  })
  .superRefine((r, ctx) => {
    const falla = (path: string, message: string) =>
      ctx.addIssue({ code: 'custom', path: [path], message });
    const hoy = hoyEnLima();
    if (
      (r.tipoVision === 'BIFOCAL' || r.tipoVision === 'PROGRESIVO') &&
      r.od.adicion === null &&
      r.oi.adicion === null
    ) {
      falla('od', 'Los lentes bifocales y progresivos necesitan la adición.');
    }
    if (r.dipLejos && r.dipCerca && r.dipCerca > r.dipLejos) {
      falla('dipCerca', 'La DIP de cerca no puede ser mayor que la de lejos.');
    }
    if (r.fecha && r.fecha > hoy) {
      falla('fecha', 'La fecha de la receta no puede ser futura.');
    }
    if (r.externa && (!r.fecha || !r.especialistaExterno)) {
      falla(
        'externa',
        'Una receta externa necesita su fecha y el nombre del especialista.',
      );
    }
  })
  .transform(({ od, oi, fecha, vence, especialistaExterno, ...r }) => ({
    /** Solo en las externas: las propias llevan la fecha en que se registran. */
    fecha: r.externa ? fecha! : null,
    vence: vence ?? null,
    medidas: {
      ...r,
      especialistaExterno: r.externa ? especialistaExterno : null,
      odEsfera: od.esfera,
      odCilindro: od.cilindro,
      odEje: od.eje,
      odAdicion: od.adicion,
      odPrisma: od.prisma,
      odBase: od.base,
      odAgudeza: od.agudeza,
      oiEsfera: oi.esfera,
      oiCilindro: oi.cilindro,
      oiEje: oi.eje,
      oiAdicion: oi.adicion,
      oiPrisma: oi.prisma,
      oiBase: oi.base,
      oiAgudeza: oi.agudeza,
    },
  }));
export type RecetaDto = z.output<typeof recetaSchema>;

export const crearRecetaQuery = z.object({ consultaId: z.uuid().optional() });
export type CrearRecetaQuery = z.output<typeof crearRecetaQuery>;

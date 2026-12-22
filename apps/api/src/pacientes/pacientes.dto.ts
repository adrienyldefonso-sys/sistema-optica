import { z } from 'zod';
import { correo } from '../auth/auth.dto.js';
import { aFecha, edad, hoyEnLima } from '../comun/fechas.js';
import { paginaSchema } from '../comun/paginas.js';
import { textoOpcional } from '../comun/texto.js';
import { Parentesco, TipoDocumento } from '../generated/prisma/enums.js';

export const MAYORIA_DE_EDAD = 18;
export const esMenor = (nacimiento: string) =>
  edad(nacimiento) < MAYORIA_DE_EDAD;

const FORMATO_DOCUMENTO: Record<TipoDocumento, [RegExp, string]> = {
  DNI: [/^\d{8}$/, 'El DNI tiene 8 dígitos.'],
  CARNE_EXTRANJERIA: [
    /^[A-Z0-9]{9,12}$/,
    'El carné de extranjería tiene de 9 a 12 letras o números.',
  ],
  PASAPORTE: [
    /^[A-Z0-9]{5,12}$/,
    'El pasaporte tiene de 5 a 12 letras o números.',
  ],
};

const persona = z.object({
  tipoDocumento: z.enum(TipoDocumento).default('DNI'),
  numeroDocumento: z.string().trim().toUpperCase(),
  nombres: z.string().trim().min(2).max(80),
  apellidos: z.string().trim().min(2).max(80),
  /** Se guarda sin espacios ni guiones, para poder buscarlo. */
  telefono: z
    .string()
    .nullish()
    .transform((v) => v?.replace(/[\s()-]/g, '') || null)
    .refine((v) => v === null || /^\+?\d{6,15}$/.test(v), {
      message: 'El teléfono tiene de 6 a 15 dígitos.',
    }),
});

function documentoValido(
  datos: { tipoDocumento: TipoDocumento; numeroDocumento: string },
  ctx: z.RefinementCtx,
) {
  const [formato, message] = FORMATO_DOCUMENTO[datos.tipoDocumento];
  if (!formato.test(datos.numeroDocumento)) {
    ctx.addIssue({ code: 'custom', path: ['numeroDocumento'], message });
  }
}

export const pacienteSchema = persona
  .extend({
    fechaNacimiento: z.iso
      .date()
      .refine((v) => v <= hoyEnLima() && v >= '1900-01-01', {
        message: 'Revisa la fecha de nacimiento.',
      }),
    email: z
      .union([z.literal('').transform(() => null), correo])
      .nullish()
      .transform((v) => v ?? null),
    direccion: textoOpcional(200),
    ocupacion: textoOpcional(80),
    consentimiento: z.boolean(),
    /** Solo para menores de edad. Si ya está registrado, se enlaza por su documento. */
    apoderado: persona
      .extend({ parentesco: z.enum(Parentesco) })
      .superRefine(documentoValido)
      .nullish(),
  })
  .superRefine(documentoValido)
  .superRefine((datos, ctx) => {
    if (!esMenor(datos.fechaNacimiento)) return;
    if (!datos.apoderado) {
      ctx.addIssue({
        code: 'custom',
        path: ['apoderado'],
        message: 'Un menor de edad necesita los datos de su apoderado.',
      });
    } else if (
      datos.apoderado.tipoDocumento === datos.tipoDocumento &&
      datos.apoderado.numeroDocumento === datos.numeroDocumento
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['apoderado', 'numeroDocumento'],
        message: 'El documento del apoderado debe ser distinto al del menor.',
      });
    }
  })
  .transform((datos) => ({
    ...datos,
    fechaNacimiento: aFecha(datos.fechaNacimiento),
    apoderado: esMenor(datos.fechaNacimiento) ? datos.apoderado! : null,
  }));
export type PacienteDto = z.output<typeof pacienteSchema>;

const condicion = z.boolean().default(false);
export const antecedentesSchema = z.object({
  diabetes: condicion,
  hipertension: condicion,
  glaucomaFamiliar: condicion,
  usaLentes: condicion,
  cirugiasOculares: textoOpcional(500),
  alergias: textoOpcional(500),
  medicacion: textoOpcional(500),
  otros: textoOpcional(1000),
});
export type AntecedentesDto = z.output<typeof antecedentesSchema>;

export const buscarSchema = z.object({
  buscar: z.string().max(100).default(''),
  pagina: paginaSchema,
});
export type BuscarDto = z.output<typeof buscarSchema>;

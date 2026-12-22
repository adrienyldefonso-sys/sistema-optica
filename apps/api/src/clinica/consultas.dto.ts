import { z } from 'zod';
import { textoOpcional } from '../comun/texto.js';

const agudeza = z.object({
  sinCorreccion: textoOpcional(20),
  conCorreccion: textoOpcional(20),
});
export const agudezaVisualSchema = z.object({ od: agudeza, oi: agudeza });

export const consultaSchema = z.object({
  motivo: z.string().trim().min(3).max(500),
  agudezaVisual: agudezaVisualSchema,
  examen: textoOpcional(4000),
  diagnostico: textoOpcional(2000),
});
export type ConsultaDto = z.output<typeof consultaSchema>;

/** Formas y textos de pacientes, consultas y recetas (apps/api: pacientes y clinica). */
export const DOCUMENTOS = {
  DNI: "DNI",
  CARNE_EXTRANJERIA: "Carné de extranjería",
  PASAPORTE: "Pasaporte",
} as const;

export const PARENTESCOS = {
  MADRE: "Madre",
  PADRE: "Padre",
  TUTOR: "Tutor",
  OTRO: "Otro",
} as const;

export const TIPOS_VISION = {
  MONOFOCAL: "Monofocal",
  BIFOCAL: "Bifocal",
  PROGRESIVO: "Progresivo",
  OCUPACIONAL: "Ocupacional",
} as const;

export const BASES = {
  SUPERIOR: "Superior",
  INFERIOR: "Inferior",
  INTERNA: "Interna",
  EXTERNA: "Externa",
} as const;

export const CATEGORIAS_ARCHIVO = {
  EXAMEN: "Examen",
  FOTO: "Foto",
  RECETA_EXTERNA: "Receta externa",
  CONSENTIMIENTO: "Consentimiento firmado",
  OTRO: "Otro",
} as const;

export const ESTADOS_VENTA = {
  COTIZACION: "Cotización",
  PENDIENTE_PAGO: "Pendiente de pago",
  PAGADA: "Pagada",
  ANULADA: "Anulada",
} as const;

export const ESTADOS_ORDEN = {
  REGISTRADA: "Registrada",
  EN_LABORATORIO: "En laboratorio",
  EN_MONTAJE: "En montaje",
  CONTROL_CALIDAD: "Control de calidad",
  LISTA: "Lista",
  ENTREGADA: "Entregada",
  ANULADA: "Anulada",
} as const;

export const CONDICIONES = {
  diabetes: "Diabetes",
  hipertension: "Hipertensión",
  glaucomaFamiliar: "Glaucoma en la familia",
  usaLentes: "Ya usaba lentes",
} as const;
export const ANTECEDENTES_TEXTO = {
  cirugiasOculares: "Cirugías oculares",
  alergias: "Alergias",
  medicacion: "Medicación actual",
  otros: "Otros antecedentes",
} as const;

export type Antecedentes = Record<keyof typeof CONDICIONES, boolean> &
  Record<keyof typeof ANTECEDENTES_TEXTO, string | null>;

export type Persona = {
  id: string;
  tipoDocumento: keyof typeof DOCUMENTOS;
  numeroDocumento: string;
  nombres: string;
  apellidos: string;
  telefono: string | null;
};

export type PacienteEnLista = Persona & { fechaNacimiento: string | null };

export type Paciente = PacienteEnLista & {
  email: string | null;
  direccion: string | null;
  ocupacion: string | null;
  antecedentes: Antecedentes | null;
  consentimientoEn: string | null;
  parentesco: keyof typeof PARENTESCOS | null;
  creadoEn: string;
  apoderado: Persona | null;
  menores: (Persona & { parentesco: keyof typeof PARENTESCOS | null })[];
};

type Agudeza = { sinCorreccion: string | null; conCorreccion: string | null };

export type ConsultaEnHistorial = {
  id: string;
  fecha: string;
  motivo: string;
  diagnostico: string | null;
  optometrista: { nombre: string };
};

export type Consulta = ConsultaEnHistorial & {
  examen: string | null;
  agudezaVisual: { od: Agudeza; oi: Agudeza } | null;
  paciente: Pick<Persona, "id" | "nombres" | "apellidos">;
  receta: Graduacion | null;
};

/** Los decimales llegan como texto. */
export type Graduacion = {
  id: string;
  fecha: string;
  vence: string;
  externa: boolean;
  tipoVision: keyof typeof TIPOS_VISION;
  odEsfera: string;
  odCilindro: string;
  odEje: number | null;
  odAdicion: string | null;
  odPrisma: string | null;
  odBase: keyof typeof BASES | null;
  odAgudeza: string | null;
  oiEsfera: string;
  oiCilindro: string;
  oiEje: number | null;
  oiAdicion: string | null;
  oiPrisma: string | null;
  oiBase: keyof typeof BASES | null;
  oiAgudeza: string | null;
};

export type RecetaEnHistorial = Graduacion & {
  especialistaExterno: string | null;
  consultaId: string | null;
  dipLejos: string | null;
  dipCerca: string | null;
  alturaMontaje: string | null;
  observaciones: string | null;
  optometrista: { nombre: string };
};

export type Receta = RecetaEnHistorial & {
  paciente: Omit<PacienteEnLista, "telefono">;
  _count: { ordenes: number };
};

export type Historial = {
  consultas: ConsultaEnHistorial[];
  recetas: RecetaEnHistorial[];
  compras: {
    id: string;
    fecha: string;
    total: string;
    saldo: string;
    estado: keyof typeof ESTADOS_VENTA;
  }[];
  trabajos: {
    id: string;
    fecha: string;
    codigo: string;
    estado: keyof typeof ESTADOS_ORDEN;
    fechaPrometida: string;
    fechaEntrega: string | null;
  }[];
};

export type Archivo = {
  id: string;
  categoria: keyof typeof CATEGORIAS_ARCHIVO;
  nombre: string;
  tamano: number;
  subidoEn: string;
  subidoPor: { nombre: string };
};

export const nombreCompleto = (p: Pick<Persona, "nombres" | "apellidos">) =>
  `${p.nombres} ${p.apellidos}`;
export const documento = (p: Pick<Persona, "tipoDocumento" | "numeroDocumento">) =>
  `${DOCUMENTOS[p.tipoDocumento]} ${p.numeroDocumento}`;

/** Dioptrías con signo y dos decimales, como se escriben en una receta. */
export function dioptrias(valor: string | number | null) {
  if (valor === null) return "—";
  const n = Number(valor);
  return `${n > 0 ? "+" : ""}${n.toFixed(2)}`;
}

/** `-1.25 / -0.50 × 90°` */
export function resumenOjo(r: Graduacion, ojo: "od" | "oi") {
  const cilindro = Number(r[`${ojo}Cilindro`]);
  const adicion = r[`${ojo}Adicion`];
  return [
    dioptrias(r[`${ojo}Esfera`]),
    cilindro !== 0 && ` / ${dioptrias(cilindro)} × ${r[`${ojo}Eje`]}°`,
    adicion !== null && ` ad. ${dioptrias(adicion)}`,
  ]
    .filter(Boolean)
    .join("");
}

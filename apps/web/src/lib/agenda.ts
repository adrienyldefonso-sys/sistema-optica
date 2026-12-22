/** Formas y textos de la agenda, los recordatorios y la página web (apps/api). */
import type { Persona } from "./clinica";

export const ESTADOS_CITA = {
  SOLICITADA: "Por confirmar",
  CONFIRMADA: "Confirmada",
  ATENDIDA: "Atendida",
  NO_ASISTIO: "No asistió",
  CANCELADA: "Cancelada",
} as const;
export type EstadoCita = keyof typeof ESTADOS_CITA;

export const TONO_CITA = {
  SOLICITADA: "alerta",
  CONFIRMADA: "neutro",
  ATENDIDA: "exito",
  NO_ASISTIO: "error",
  CANCELADA: "error",
} as const;

export type Cita = {
  id: string;
  optometristaId: string;
  optometrista: { id: string; nombre: string };
  pacienteId: string | null;
  paciente: Pick<Persona, "id" | "nombres" | "apellidos" | "telefono"> | null;
  nombre: string;
  telefono: string;
  email: string | null;
  inicio: string;
  fin: string;
  motivo: string | null;
  notas: string | null;
  estado: EstadoCita;
  origen: "OPTICA" | "WEB";
  creadaEn: string;
};

export type AgendaDelDia = {
  dia: string;
  duracion: number;
  porConfirmar: Cita[];
  optometristas: {
    id: string;
    nombre: string;
    tieneHorario: boolean;
    bloqueo: boolean;
    libres: string[];
    citas: Cita[];
  }[];
};

export type HorarioDe = {
  id: string;
  nombre: string;
  horarios: { diaSemana: number; desde: number; hasta: number }[];
  bloqueos: { id: string; desde: string; hasta: string; motivo: string | null }[];
};

/** De lunes a domingo; el número es el que usa la API (0 es domingo). */
export const DIAS_SEMANA = [
  [1, "Lunes"],
  [2, "Martes"],
  [3, "Miércoles"],
  [4, "Jueves"],
  [5, "Viernes"],
  [6, "Sábado"],
  [0, "Domingo"],
] as const;

/** Minutos desde la medianoche ↔ `HH:MM`. */
export const aHora = (minutos: number) =>
  `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;
export function aMinutos(hora: string) {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

export const minutosDe = ({ inicio, fin }: Pick<Cita, "inicio" | "fin">) =>
  (Date.parse(fin) - Date.parse(inicio)) / 60_000;

export const TIPOS_RECORDATORIO = {
  CITA: "Cita",
  TRABAJO_LISTO: "Trabajo listo",
  CONTROL_ANUAL: "Control anual",
} as const;
export const ESTADOS_RECORDATORIO = {
  PENDIENTE: "Pendiente",
  SIMULADO: "Simulado",
  ENVIADO: "Enviado",
  FALLIDO: "Falló",
} as const;

export type Recordatorio = {
  id: string;
  tipo: keyof typeof TIPOS_RECORDATORIO;
  canal: "WHATSAPP" | "CORREO";
  destino: string;
  nombre: string;
  mensaje: string;
  pacienteId: string | null;
  estado: keyof typeof ESTADOS_RECORDATORIO;
  error: string | null;
  creadoEn: string;
};

export type ConfiguracionWeb = {
  telefono: string | null;
  whatsapp: string | null;
  email: string | null;
  horario: string | null;
  facebook: string | null;
  instagram: string | null;
  tiktok: string | null;
  mapa: string | null;
  reservas: boolean;
  duracionCita: number;
  mostrarPrecios: boolean;
};

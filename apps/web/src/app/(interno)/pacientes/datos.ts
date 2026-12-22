import "server-only";
import { api } from "@/lib/api";
import type { Consulta, Historial, Paciente, Receta } from "@/lib/clinica";
import { noEncontrado } from "@/lib/paginas";

const id = encodeURIComponent;

export const obtenerPaciente = (pacienteId: string) =>
  api<Paciente>(`/pacientes/${id(pacienteId)}`).catch(noEncontrado);
export const obtenerHistorial = (pacienteId: string) =>
  api<Historial>(`/pacientes/${id(pacienteId)}/historial`).catch(noEncontrado);
export const obtenerConsulta = (consultaId: string) =>
  api<Consulta>(`/consultas/${id(consultaId)}`).catch(noEncontrado);
export const obtenerReceta = (recetaId: string) =>
  api<Receta>(`/recetas/${id(recetaId)}`).catch(noEncontrado);

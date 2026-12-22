import {
  aFecha,
  diaDeSemana,
  instanteEnLima,
  sumarDias,
} from '../comun/fechas.js';

export type Tramo = { diaSemana: number; desde: number; hasta: number };
export type Rango = { inicio: Date; fin: Date };
export type Bloqueo = { desde: Date; hasta: Date };

export type AgendaDe = {
  horarios: Tramo[];
  bloqueos: Bloqueo[];
  ocupados: Rango[];
};

export const seCruzan = (a: Rango, b: Rango) =>
  a.inicio < b.fin && b.inicio < a.fin;

export const estaBloqueado = (dia: string, bloqueos: Bloqueo[]) =>
  bloqueos.some((b) => aFecha(dia) >= b.desde && aFecha(dia) <= b.hasta);

/** Horas libres de un optometrista en un día, a partir de `desde`. */
export function horasLibres(
  dia: string,
  { horarios, bloqueos, ocupados }: AgendaDe,
  duracion: number,
  desde: Date,
): Date[] {
  if (estaBloqueado(dia, bloqueos)) return [];
  const libres: Date[] = [];
  const tramos = horarios
    .filter((t) => t.diaSemana === diaDeSemana(dia))
    .sort((a, b) => a.desde - b.desde);
  for (const tramo of tramos) {
    for (let m = tramo.desde; m + duracion <= tramo.hasta; m += duracion) {
      const turno = {
        inicio: instanteEnLima(dia, m),
        fin: instanteEnLima(dia, m + duracion),
      };
      if (turno.inicio >= desde && !ocupados.some((o) => seCruzan(o, turno))) {
        libres.push(turno.inicio);
      }
    }
  }
  return libres;
}

export const diasDesde = (dia: string, cantidad: number) =>
  Array.from({ length: cantidad }, (_, i) => sumarDias(dia, i));

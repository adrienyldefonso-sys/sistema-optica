import { aFecha, instanteEnLima } from '../comun/fechas.js';
import { horasLibres } from './disponibilidad.js';

// 2026-12-28 es lunes.
const LUNES = '2026-12-28';
const horarios = [{ diaSemana: 1, desde: 9 * 60, hasta: 11 * 60 }];
const base = { horarios, bloqueos: [], ocupados: [] };
const antes = instanteEnLima('2026-12-01');
const hora = (d: Date) => d.toISOString().slice(11, 16);

describe('horasLibres', () => {
  it('reparte el tramo en turnos completos, en hora de Lima', () => {
    expect(horasLibres(LUNES, base, 30, antes).map(hora)).toEqual([
      '14:00',
      '14:30',
      '15:00',
      '15:30',
    ]);
    expect(horasLibres(LUNES, base, 45, antes)).toHaveLength(2);
    expect(horasLibres('2026-12-29', base, 30, antes)).toEqual([]);
  });

  it('quita lo ocupado, aunque se cruce a medias, y lo que ya pasó', () => {
    const ocupados = [
      {
        inicio: instanteEnLima(LUNES, 9 * 60 + 15),
        fin: instanteEnLima(LUNES, 9 * 60 + 45),
      },
    ];
    expect(
      horasLibres(LUNES, { ...base, ocupados }, 30, antes).map(hora),
    ).toEqual(['15:00', '15:30']);
    expect(
      horasLibres(LUNES, base, 30, instanteEnLima(LUNES, 10 * 60 + 1)).map(
        hora,
      ),
    ).toEqual(['15:30']);
  });

  it('un bloqueo cierra el día completo, incluidos sus extremos', () => {
    const bloqueos = [{ desde: aFecha('2026-12-24'), hasta: aFecha(LUNES) }];
    expect(horasLibres(LUNES, { ...base, bloqueos }, 30, antes)).toEqual([]);
    expect(
      horasLibres('2027-01-04', { ...base, bloqueos }, 30, antes),
    ).toHaveLength(4);
  });
});

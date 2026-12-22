import { type RecetaDto, recetaSchema } from './recetas.dto.js';

const ojo = { esfera: -1.25, cilindro: -0.5, eje: 90 };
const base = { od: ojo, oi: ojo, tipoVision: 'MONOFOCAL' };

const errores = (cambios: object) => {
  const r = recetaSchema.safeParse({ ...base, ...cambios });
  return r.success ? [] : r.error.issues.map((i) => i.message);
};
const conOd = (cambios: object) => ({ od: { ...ojo, ...cambios } });

describe('validación de recetas (RF-11)', () => {
  it('acepta una receta mínima', () => expect(errores({})).toEqual([]));

  it.each([
    ['esfera fuera de paso', { esfera: -1.3 }],
    ['esfera fuera de rango', { esfera: 30.25 }],
    ['esfera vacía', { esfera: null }],
    ['cilindro fuera de paso', { cilindro: -0.6 }],
    ['cilindro positivo', { cilindro: 0.5 }],
    ['eje mayor a 180', { eje: 181 }],
    ['eje negativo', { eje: -1 }],
    ['eje con decimales', { eje: 90.5 }],
    ['cilindro sin eje', { eje: null }],
    ['prisma sin base', { prisma: 1 }],
    ['base sin prisma', { base: 'INTERNA' }],
  ])('rechaza %s', (_, cambios) => {
    expect(errores(conOd(cambios)).length).toBeGreaterThan(0);
  });

  it('acepta los extremos del eje', () => {
    expect(errores(conOd({ eje: 0 }))).toEqual([]);
    expect(errores(conOd({ eje: 180 }))).toEqual([]);
  });

  it('descarta el eje cuando no hay cilindro', () => {
    const dto: RecetaDto = recetaSchema.parse({
      ...base,
      ...conOd({ cilindro: 0, eje: 45 }),
    });
    expect(dto.medidas.odEje).toBeNull();
  });

  it('pide adición en bifocales y progresivos', () => {
    for (const tipoVision of ['BIFOCAL', 'PROGRESIVO']) {
      expect(errores({ tipoVision })).toHaveLength(1);
      expect(errores({ tipoVision, ...conOd({ adicion: 2 }) })).toEqual([]);
    }
  });

  it('la DIP de cerca no supera a la de lejos', () => {
    expect(errores({ dipLejos: 62, dipCerca: 59.5 })).toEqual([]);
    expect(errores({ dipLejos: 60, dipCerca: 62 })).toHaveLength(1);
  });

  it('una receta externa necesita fecha pasada y especialista', () => {
    expect(errores({ externa: true })).toHaveLength(1);
    const externa = { externa: true, especialistaExterno: 'Dra. Ruiz' };
    expect(errores({ ...externa, fecha: '2026-01-10' })).toEqual([]);
    expect(errores({ ...externa, fecha: '2999-01-10' })).toHaveLength(1);
  });
});

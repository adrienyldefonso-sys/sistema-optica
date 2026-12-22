import {
  type PrecioLuna,
  Prisma,
  type Receta,
} from '../generated/prisma/client.js';
import { lunaDeReceta, precioDeLista } from './lunas-de-receta.js';

const d = (n: number) => new Prisma.Decimal(n);

describe('lunas de una receta', () => {
  const receta = {
    odEsfera: d(-2),
    odCilindro: d(-0.5),
    odEje: 90,
    odAdicion: d(2.25),
    odPrisma: null,
    oiEsfera: d(-1.75),
    oiCilindro: d(0),
    oiEje: null,
    oiAdicion: null,
    oiPrisma: d(1),
  } as Receta;

  it('usa la medida de lejos, o le suma la adición para cerca', () => {
    expect(lunaDeReceta(receta, 'OD', 'MONOFOCAL', 'LEJOS')).toEqual({
      ojo: 'OD',
      esfera: -2,
      cilindro: -0.5,
      eje: 90,
      adicion: null,
      soloLaboratorio: false,
    });
    expect(lunaDeReceta(receta, 'OD', 'MONOFOCAL', 'CERCA').esfera).toBe(0.25);
  });

  it('pide al laboratorio los multifocales y las lunas con prisma', () => {
    const progresivo = lunaDeReceta(receta, 'OD', 'PROGRESIVO', 'LEJOS');
    expect(progresivo).toMatchObject({
      esfera: -2,
      adicion: 2.25,
      soloLaboratorio: true,
    });
    expect(
      lunaDeReceta(receta, 'OI', 'MONOFOCAL', 'LEJOS').soloLaboratorio,
    ).toBe(true);
  });

  it('sin adición no hay luna de cerca ni progresiva', () => {
    expect(() => lunaDeReceta(receta, 'OI', 'MONOFOCAL', 'CERCA')).toThrow();
    expect(() => lunaDeReceta(receta, 'OI', 'PROGRESIVO', 'LEJOS')).toThrow();
  });
});

describe('precioDeLista', () => {
  const tramo = (esfera: number, cilindro: number, precio: number) =>
    ({
      esferaHasta: d(esfera),
      cilindroHasta: d(cilindro),
      precio: d(precio),
    }) as PrecioLuna;
  const lista = [tramo(6, 4, 90), tramo(4, 2, 60)];

  it('toma el tramo más barato que cubre la medida, sin importar el signo', () => {
    const precio = (esfera: number, cilindro: number) =>
      precioDeLista(lista, { esfera, cilindro })?.toNumber() ?? null;
    expect(precio(-4, -2)).toBe(60);
    expect(precio(4.25, 0)).toBe(90);
    expect(precio(1, -2.25)).toBe(90);
    expect(precio(-6.25, 0)).toBeNull();
  });
});

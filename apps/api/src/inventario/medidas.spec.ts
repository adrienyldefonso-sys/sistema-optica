import {
  aCilindroNegativo,
  esferaSchema,
  claveMedida,
  textoMedida,
} from './medidas.js';

describe('medidas', () => {
  it('transpone el cilindro positivo y deja igual el negativo', () => {
    expect(aCilindroNegativo({ esfera: 1, cilindro: 0.5 })).toEqual({
      esfera: 1.5,
      cilindro: -0.5,
    });
    expect(aCilindroNegativo({ esfera: -2, cilindro: -0.75 })).toEqual({
      esfera: -2,
      cilindro: -0.75,
    });
    // Sin ceros negativos.
    expect(aCilindroNegativo({ esfera: -0, cilindro: -0 })).toEqual({
      esfera: 0,
      cilindro: 0,
    });
  });

  it('solo acepta pasos de 0.25', () => {
    expect(esferaSchema.safeParse(-3.75).success).toBe(true);
    expect(esferaSchema.safeParse(-3.8).success).toBe(false);
  });

  it('muestra la medida con signo y dos decimales', () => {
    expect(textoMedida({ esfera: 1.5, cilindro: 0 })).toBe(
      'esf +1.50 cil 0.00',
    );
    expect(claveMedida({ esfera: '-2.50', cilindro: '0.00' })).toBe('-2.5/0');
  });
});

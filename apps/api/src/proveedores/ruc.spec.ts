import { rucValido } from './ruc.js';

describe('rucValido', () => {
  it('acepta un RUC real y rechaza un dígito cambiado', () => {
    expect(rucValido('20131312955')).toBe(true); // SUNAT
    expect(rucValido('20131312954')).toBe(false);
    expect(rucValido('20131312995')).toBe(false);
  });

  it('rechaza prefijos y largos que no existen', () => {
    expect(rucValido('30131312955')).toBe(false);
    expect(rucValido('2013131295')).toBe(false);
  });
});

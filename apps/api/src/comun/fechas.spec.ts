import { edad, unAnioDespues } from './fechas.js';

describe('fechas', () => {
  it('cuenta los años cumplidos', () => {
    expect(edad('2008-12-22', '2026-12-21')).toBe(17);
    expect(edad('2008-12-22', '2026-12-22')).toBe(18);
    expect(edad('2026-01-01', '2026-12-22')).toBe(0);
  });

  it('suma un año, también desde el 29 de febrero', () => {
    expect(unAnioDespues('2026-12-22')).toBe('2027-12-22');
    expect(unAnioDespues('2028-02-29')).toBe('2029-02-28');
  });
});

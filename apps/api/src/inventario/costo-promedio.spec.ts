import { nuevoCostoPromedio } from './costo-promedio.js';

describe('nuevoCostoPromedio', () => {
  it('pondera por cantidad y redondea a 4 decimales', () => {
    expect(nuevoCostoPromedio(10, '8.00', 10, '10.00').toString()).toBe('9');
    expect(nuevoCostoPromedio(2, '10', 1, '5').toString()).toBe('8.3333');
  });

  it('sin stock previo vale el costo que entra', () => {
    expect(nuevoCostoPromedio(0, '99', 4, '12.50').toString()).toBe('12.5');
  });
});

import {
  armarLineas,
  montoEnLetras,
  repartir,
  separarIgv,
} from './importes.js';

const textos = (montos: { toFixed(n: number): string }[]) =>
  montos.map((m) => m.toFixed(2));

describe('importes de un comprobante', () => {
  it('separa el IGV de un precio que ya lo incluye', () => {
    const { gravada, igv } = separarIgv('118');
    expect(textos([gravada, igv])).toEqual(['100.00', '18.00']);
    const raro = separarIgv('99.99');
    expect(raro.gravada.plus(raro.igv).toFixed(2)).toBe('99.99');
  });

  it('reparte sin perder ni inventar céntimos', () => {
    expect(textos(repartir(10, [1, 1, 1]))).toEqual(['3.33', '3.34', '3.33']);
    expect(textos(repartir('0.01', [5, 5]))).toEqual(['0.01', '0.00']);
    expect(textos(repartir(0, [0, 0]))).toEqual(['0.00', '0.00']);
  });

  it('las líneas suman el total, la base y el IGV', () => {
    const total = '233.33';
    const lineas = armarLineas(
      [
        { descripcion: 'Montura', cantidad: 1, importe: 150 },
        { descripcion: 'Luna OD', cantidad: 1, importe: 55 },
        { descripcion: 'Luna OI', cantidad: 1, importe: 55 },
      ],
      total,
    );
    const sumar = (campo: 'importe' | 'valor' | 'igv') =>
      lineas.reduce((s, l) => s + Math.round(Number(l[campo]) * 100), 0) / 100;
    const { gravada, igv } = separarIgv(total);
    expect(sumar('importe')).toBe(233.33);
    expect(sumar('valor')).toBe(Number(gravada));
    expect(sumar('igv')).toBe(Number(igv));
  });

  it('escribe el importe en letras', () => {
    expect(montoEnLetras('0.50')).toBe('Cero con 50/100 soles');
    expect(montoEnLetras(100)).toBe('Cien con 00/100 soles');
    expect(montoEnLetras('121.05')).toBe('Ciento veintiuno con 05/100 soles');
    expect(montoEnLetras(1536)).toBe(
      'Mil quinientos treinta y seis con 00/100 soles',
    );
    expect(montoEnLetras(21_000)).toBe('Veintiún mil con 00/100 soles');
    expect(montoEnLetras(2_000_031)).toBe(
      'Dos millones treinta y uno con 00/100 soles',
    );
  });
});

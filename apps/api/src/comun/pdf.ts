import { LOGO } from '../clinica/logo.js';
import { deFecha } from './fechas.js';

/** Colores y piezas comunes de los impresos de la óptica. */
export const MARCA = '#0f4c5c';
export const TINTA = '#14262b';
export const TENUE = '#566a70';
export const LINEA = '#d5dede';
export const SUAVE = '#e1edef';
export const MARGEN = 32;

type Estilo = {
  negrita?: boolean;
  tamano?: number;
  color?: string;
  align?: 'left' | 'center' | 'right';
};

/** El PDF completo en memoria, cuando se llame a `doc.end()`. */
export function aBuffer(doc: PDFKit.PDFDocument): Promise<Buffer> {
  const partes: Buffer[] = [];
  return new Promise((resolver, rechazar) => {
    doc.on('data', (parte: Buffer) => partes.push(parte));
    doc.on('end', () => resolver(Buffer.concat(partes)));
    doc.on('error', rechazar);
  });
}

export function lienzo(doc: PDFKit.PDFDocument) {
  /** Texto de una línea: lo que no cabe se corta con puntos suspensivos. */
  const linea = (
    texto: string,
    x: number,
    y: number,
    width: number,
    {
      negrita = false,
      tamano = 10,
      color = TINTA,
      align = 'left',
    }: Estilo = {},
  ) =>
    doc
      .font(negrita ? 'Helvetica-Bold' : 'Helvetica')
      .fontSize(tamano)
      .fillColor(color)
      .text(texto, x, y, {
        width,
        height: tamano * 1.2,
        ellipsis: true,
        align,
      });

  /** Un valor con su nombre en pequeño encima. */
  const dato = (
    etiqueta: string,
    valor: string,
    x: number,
    y: number,
    width: number,
  ) => {
    linea(etiqueta, x, y, width, { tamano: 7.5, color: TENUE });
    linea(valor, x, y + 10, width);
  };

  const raya = (y: number, grosor = 0.75, color = LINEA) =>
    doc
      .moveTo(MARGEN, y)
      .lineTo(doc.page.width - MARGEN, y)
      .lineWidth(grosor)
      .stroke(color);

  /** Logo y dirección a la izquierda; título y detalle a la derecha. Termina en y = 71. */
  const encabezado = (
    titulo: string,
    detalle: string,
    direccion: string | null,
  ) => {
    const derecha = doc.page.width - MARGEN;
    doc
      .save()
      .translate(MARGEN, 18)
      .scale(34 / LOGO.alto)
      .path(LOGO.trazo)
      .fill(TINTA)
      .restore();
    if (direccion) {
      linea(direccion, MARGEN, 58, derecha - MARGEN - 150, {
        tamano: 8,
        color: TENUE,
      });
    }
    linea(titulo, derecha - 220, 33, 220, {
      negrita: true,
      tamano: 12,
      align: 'right',
    });
    linea(detalle, derecha - 220, 50, 220, { tamano: 9, align: 'right' });
    raya(71, 1.5, MARCA);
  };

  return { linea, dato, raya, encabezado };
}

type Numero = { toNumber(): number } | null;

export const dioptrias = (valor: Numero) => {
  if (valor === null) return '—';
  const n = valor.toNumber();
  return `${n > 0 ? '+' : ''}${n.toFixed(2)}`;
};
export const milimetros = (valor: Numero) =>
  valor === null ? '—' : `${valor.toNumber()} mm`;
/** Días de calendario (`@db.Date`) como 22/12/2026. */
export const dia = (valor: Date) =>
  deFecha(valor).split('-').reverse().join('/');

export const DOCUMENTOS = {
  DNI: 'DNI',
  CARNE_EXTRANJERIA: 'Carné de extranjería',
  PASAPORTE: 'Pasaporte',
};
export const VISION = {
  MONOFOCAL: 'Monofocal',
  BIFOCAL: 'Bifocal',
  PROGRESIVO: 'Progresivo',
  OCUPACIONAL: 'Ocupacional',
};

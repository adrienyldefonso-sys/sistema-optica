import bwip from 'bwip-js/node';
import PDFDocument from 'pdfkit';
import { aBuffer } from '../comun/pdf.js';

const MM = 72 / 25.4;
const ANCHO = 50 * MM;
const ALTO = 25 * MM;

type Articulo = {
  marca: string;
  modelo: string;
  color: string | null;
  talla: string | null;
  codigoBarras: string;
  precio: { toNumber(): number };
};

/** Etiquetas de 50 × 25 mm con código de barras Code 128 (RF-29). */
export function crearEtiquetasPdf(
  articulo: Articulo,
  { cantidad, formato }: { cantidad: number; formato: 'rollo' | 'a4' },
) {
  const doc = new PDFDocument({
    size: formato === 'rollo' ? [ANCHO, ALTO] : 'A4',
    margin: 0,
    info: { Title: `Etiquetas ${articulo.codigoBarras}` },
  });
  const listo = aBuffer(doc);
  const columnas = formato === 'rollo' ? 1 : 4;
  const filas = formato === 'rollo' ? 1 : 11;
  const izquierda = (doc.page.width - columnas * ANCHO) / 2;
  const arriba = (doc.page.height - filas * ALTO) / 2;
  for (let i = 0; i < cantidad; i++) {
    const lugar = i % (columnas * filas);
    if (i > 0 && lugar === 0) doc.addPage();
    dibujar(
      doc,
      articulo,
      izquierda + (lugar % columnas) * ANCHO,
      arriba + Math.floor(lugar / columnas) * ALTO,
    );
  }
  doc.end();
  return listo;
}

function dibujar(
  doc: PDFKit.PDFDocument,
  articulo: Articulo,
  x: number,
  y: number,
) {
  const margen = 2.5 * MM;
  const width = ANCHO - margen * 2;
  const linea = (
    texto: string,
    arriba: number,
    tamano: number,
    negrita = false,
    align: 'left' | 'center' | 'right' = 'left',
  ) =>
    doc
      .font(negrita ? 'Helvetica-Bold' : 'Helvetica')
      .fontSize(tamano)
      .fillColor('#000')
      .text(texto, x + margen, y + arriba, {
        width,
        height: tamano * 1.2,
        ellipsis: true,
        align,
      });
  linea(`${articulo.marca} ${articulo.modelo}`, 5, 8, true);
  linea([articulo.color, articulo.talla].filter(Boolean).join(' · '), 15, 6.5);

  const [{ sbs }] = bwip.raw({
    bcid: 'code128',
    text: articulo.codigoBarras,
  }) as { sbs: number[] }[];
  const modulos = sbs.reduce((suma, n) => suma + n, 0);
  // Barras de hasta 0.33 mm, con la zona blanca que el lector necesita a los lados.
  const modulo = Math.min(0.33 * MM, width / modulos);
  let barra = x + (ANCHO - modulo * modulos) / 2;
  sbs.forEach((n, i) => {
    if (i % 2 === 0) doc.rect(barra, y + 25, n * modulo, 26);
    barra += n * modulo;
  });
  doc.fill('#000');
  linea(articulo.codigoBarras, 53, 6.5, false, 'left');
  linea(`S/ ${articulo.precio.toNumber().toFixed(2)}`, 52, 10, true, 'right');
}

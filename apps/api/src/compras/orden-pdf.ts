import PDFDocument from 'pdfkit';
import { LOGO } from '../clinica/logo.js';
import { deFecha, hoyEnLima } from '../comun/fechas.js';
import { type CompraCompleta, nombreDe } from './compras.service.js';

const MARCA = '#0f4c5c';
const TINTA = '#14262b';
const TENUE = '#566a70';
const LINEA = '#d5dede';
const SUAVE = '#e1edef';

const VISION = {
  MONOFOCAL: 'Monofocal',
  BIFOCAL: 'Bifocal',
  PROGRESIVO: 'Progresivo',
  OCUPACIONAL: 'Ocupacional',
};

const fecha = (iso: string) => iso.split('-').reverse().join('/');

/** Orden de compra en A4, para enviar al proveedor. */
export function crearOrdenCompraPdf(orden: CompraCompleta): Promise<Buffer> {
  const doc = new PDFDocument({
    size: 'A4',
    margin: 40,
    info: {
      Title: `Orden de compra ${orden.numero}`,
      Author: 'Óptica Ares Vision',
    },
  });
  const partes: Buffer[] = [];
  const listo = new Promise<Buffer>((resolver, rechazar) => {
    doc.on('data', (parte: Buffer) => partes.push(parte));
    doc.on('end', () => resolver(Buffer.concat(partes)));
    doc.on('error', rechazar);
  });
  const izquierda = 40;
  const ancho = doc.page.width - 80;
  const derecha = izquierda + ancho;
  const fin = doc.page.height - 60;

  const texto = (
    valor: string,
    x: number,
    y: number,
    width: number,
    { negrita = false, tamano = 10, color = TINTA, align = 'left' } = {},
  ) =>
    doc
      .font(negrita ? 'Helvetica-Bold' : 'Helvetica')
      .fontSize(tamano)
      .fillColor(color)
      .text(valor, x, y, {
        width,
        height: tamano * 1.2,
        ellipsis: true,
        align: align as 'left' | 'right',
      });

  doc
    .save()
    .translate(izquierda, 36)
    .scale(36 / LOGO.alto)
    .path(LOGO.trazo)
    .fill(TINTA)
    .restore();
  texto(`Orden de compra N.º ${orden.numero}`, derecha - 260, 38, 260, {
    negrita: true,
    tamano: 14,
    align: 'right',
  });
  texto(`Fecha: ${fecha(hoyEnLima())}`, derecha - 260, 58, 260, {
    align: 'right',
  });
  doc.moveTo(izquierda, 82).lineTo(derecha, 82).lineWidth(1.5).stroke(MARCA);

  const mitad = ancho / 2 - 10;
  texto('Proveedor', izquierda, 94, mitad, { tamano: 8, color: TENUE });
  texto(orden.proveedor.razonSocial, izquierda, 105, mitad, { negrita: true });
  texto(`RUC ${orden.proveedor.ruc}`, izquierda, 119, mitad);
  texto('Entregar en', izquierda + ancho / 2, 94, mitad, {
    tamano: 8,
    color: TENUE,
  });
  texto(
    orden.sede.direccion ?? orden.sede.nombre,
    izquierda + ancho / 2,
    105,
    mitad,
  );
  if (orden.fechaEsperada) {
    texto(
      `Fecha esperada: ${fecha(deFecha(orden.fechaEsperada))}`,
      izquierda + ancho / 2,
      119,
      mitad,
    );
  }

  let y = 144;
  if (orden.observaciones) {
    doc.font('Helvetica').fontSize(10).fillColor(TINTA);
    doc.text(orden.observaciones, izquierda, y, { width: ancho });
    y = doc.y + 12;
  }

  const columnas = [ancho - 210, 60, 70, 80];
  const fila = (celdas: string[], estilo = {}) => {
    let x = izquierda;
    celdas.forEach((celda, i) => {
      texto(celda, x + 6, y + 5, columnas[i] - 12, {
        ...estilo,
        align: i === 0 ? 'left' : 'right',
      });
      x += columnas[i];
    });
    y += 20;
  };
  const encabezado = () => {
    doc.rect(izquierda, y, ancho, 20).fill(SUAVE);
    fila(['Producto', 'Unidades', 'Costo', 'Importe'], {
      tamano: 9,
      color: MARCA,
    });
  };
  const espacio = (alto: number) => {
    if (y + alto <= fin) return;
    doc.addPage();
    y = 40;
    encabezado();
  };

  encabezado();
  let grupo = '';
  for (const linea of orden.lineas) {
    const luna = linea.lunaVariante;
    const deLinea = luna
      ? `${luna.calidad.nombre}, ${VISION[luna.tipoVision].toLowerCase()}`
      : 'Monturas y accesorios';
    if (deLinea !== grupo) {
      grupo = deLinea;
      espacio(40);
      fila([grupo, '', '', ''], { negrita: true });
    }
    espacio(20);
    const nombre = nombreDe(linea).replace(/^la luna esf/, 'Esf');
    fila([
      nombre,
      String(linea.cantidad),
      linea.costoUnitario.toFixed(2),
      linea.costoUnitario.times(linea.cantidad).toFixed(2),
    ]);
    doc.moveTo(izquierda, y).lineTo(derecha, y).lineWidth(0.5).stroke(LINEA);
  }
  espacio(40);
  fila(['Total en soles, con IGV', String(orden.unidades), '', orden.total], {
    negrita: true,
  });

  doc.end();
  return listo;
}

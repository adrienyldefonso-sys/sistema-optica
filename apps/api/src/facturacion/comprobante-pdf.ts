import PDFDocument from 'pdfkit';
import { LOGO } from '../clinica/logo.js';
import type { ComprobanteCompleto } from './facturacion.service.js';
import { numeroVenta } from '../ventas/numero.js';
import { montoEnLetras } from './importes.js';

const TINTA = '#000000';
const ANCHO = 226; // papel de 80 mm
const MARGEN = 12;
const UTIL = ANCHO - MARGEN * 2;

const TITULOS = {
  BOLETA: 'BOLETA DE VENTA ELECTRÓNICA',
  FACTURA: 'FACTURA ELECTRÓNICA',
  NOTA_CREDITO_BOLETA: 'NOTA DE CRÉDITO ELECTRÓNICA',
  NOTA_CREDITO_FACTURA: 'NOTA DE CRÉDITO ELECTRÓNICA',
};
const MOTIVOS = {
  ANULACION: 'Anulación de la operación',
  ERROR_EN_RUC: 'Anulación por error en el RUC',
  DEVOLUCION_TOTAL: 'Devolución total',
  DEVOLUCION_PARCIAL: 'Devolución por ítem',
};
const DOCUMENTOS: Record<string, string> = {
  '1': 'DNI',
  '4': 'Carné de extranjería',
  '6': 'RUC',
  '7': 'Pasaporte',
};

const fecha = new Intl.DateTimeFormat('es-PE', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Lima',
});
const numeroDe = (c: { serie: string; numero: number }) =>
  `${c.serie}-${String(c.numero).padStart(8, '0')}`;

/** Representación impresa para ticketera de 80 mm, del largo justo. */
export async function crearComprobantePdf(c: ComprobanteCompleto) {
  // Primero se dibuja en una hoja larga, solo para saber cuánto ocupa.
  const { alto } = await dibujar(c, 14_000);
  return (await dibujar(c, alto + MARGEN)).pdf;
}

async function dibujar(c: ComprobanteCompleto, altoHoja: number) {
  const doc = new PDFDocument({
    size: [ANCHO, altoHoja],
    margins: { top: MARGEN, bottom: 0, left: MARGEN, right: MARGEN },
    info: {
      Title: `${TITULOS[c.tipo]} ${numeroDe(c)}`,
      Author: c.emisor.razonSocial,
    },
  });
  const partes: Buffer[] = [];
  const listo = new Promise<Buffer>((resolver, rechazar) => {
    doc.on('data', (parte: Buffer) => partes.push(parte));
    doc.on('end', () => resolver(Buffer.concat(partes)));
    doc.on('error', rechazar);
  });

  let y = MARGEN;
  const texto = (
    valor: string,
    { negrita = false, tamano = 8, align = 'left' } = {},
  ) => {
    doc
      .font(negrita ? 'Helvetica-Bold' : 'Helvetica')
      .fontSize(tamano)
      .fillColor(TINTA)
      .text(valor, MARGEN, y, {
        width: UTIL,
        align: align as 'left' | 'center',
      });
    y = doc.y + 2;
  };
  /** Un texto a la izquierda, que puede ocupar varias líneas, y un importe a la derecha. */
  const par = (izquierda: string, derecha: string, negrita = false) => {
    doc
      .font(negrita ? 'Helvetica-Bold' : 'Helvetica')
      .fontSize(8)
      .fillColor(TINTA)
      .text(derecha, ANCHO - MARGEN - 60, y, { width: 60, align: 'right' })
      .text(izquierda, MARGEN, y, { width: UTIL - 64 });
    y = doc.y + 2;
  };
  const raya = () => {
    y += 3;
    doc
      .moveTo(MARGEN, y)
      .lineTo(ANCHO - MARGEN, y)
      .lineWidth(0.5)
      .dash(2, { space: 2 })
      .stroke(TINTA)
      .undash();
    y += 5;
  };
  const centro = { align: 'center' };

  const { emisor } = c;
  const escala = 30 / LOGO.alto;
  doc
    .save()
    .translate((ANCHO - LOGO.ancho * escala) / 2, y)
    .scale(escala)
    .path(LOGO.trazo)
    .fill(TINTA)
    .restore();
  y += 36;
  if (emisor.nombreComercial) {
    texto(emisor.nombreComercial, { ...centro, negrita: true, tamano: 10 });
  }
  texto(emisor.razonSocial, { ...centro, negrita: true });
  texto(`RUC ${emisor.ruc}`, centro);
  texto(emisor.direccion, centro);
  raya();
  texto(TITULOS[c.tipo], { ...centro, negrita: true, tamano: 9 });
  texto(numeroDe(c), { ...centro, negrita: true, tamano: 10 });
  if (c.modo === 'PRUEBA') {
    texto('DOCUMENTO DE PRUEBA, SIN VALOR TRIBUTARIO', {
      ...centro,
      negrita: true,
    });
  } else if (c.estado === 'RECHAZADO') {
    texto('RECHAZADO POR SUNAT, SIN VALOR', { ...centro, negrita: true });
  }
  raya();
  texto(`Fecha: ${fecha.format(c.emitidoEn)}`);
  texto(`Cliente: ${c.clienteNombre}`);
  if (DOCUMENTOS[c.clienteTipo]) {
    texto(`${DOCUMENTOS[c.clienteTipo]}: ${c.clienteNumero}`);
  }
  if (c.clienteDireccion) texto(`Dirección: ${c.clienteDireccion}`);
  if (c.modifica && c.motivo) {
    texto(`Modifica: ${numeroDe(c.modifica)}`);
    texto(`Motivo: ${MOTIVOS[c.motivo]}`);
  }
  texto(`Venta ${numeroVenta(c.venta.numero)}. Atendió ${c.usuario.nombre}`);
  raya();
  for (const linea of c.lineas) {
    par(`${linea.cantidad} x ${linea.descripcion}`, linea.importe);
  }
  raya();
  par('Op. gravada', c.gravada.toFixed(2));
  par('IGV 18 %', c.igv.toFixed(2));
  par('Total S/', c.total.toFixed(2), true);
  y += 2;
  texto(`Son: ${montoEnLetras(c.total)}`);
  if (c.codigoHash) texto(`Resumen: ${c.codigoHash}`);
  raya();
  texto(
    c.modo === 'PRUEBA'
      ? 'Emitido para probar el sistema. No se envió a SUNAT.'
      : 'Representación impresa del comprobante electrónico.',
    centro,
  );

  doc.end();
  return { alto: y, pdf: await listo };
}

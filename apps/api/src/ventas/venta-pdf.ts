import PDFDocument from 'pdfkit';
import { leerConfig } from '../comun/config.js';
import { aFecha, hoyEnLima } from '../comun/fechas.js';
import {
  aBuffer,
  dia,
  DOCUMENTOS,
  lienzo,
  MARCA,
  MARGEN,
  SUAVE,
  TENUE,
} from '../comun/pdf.js';
import { numeroVenta } from './numero.js';
import type { VentaCompleta } from './ventas.service.js';

const METODOS = {
  EFECTIVO: 'Efectivo',
  TARJETA: 'Tarjeta',
  TRANSFERENCIA: 'Transferencia',
  YAPE: 'Yape',
  PLIN: 'Plin',
};
const soles = (monto: { toNumber(): number }) =>
  `S/ ${monto.toNumber().toFixed(2)}`;
const enLima = new Intl.DateTimeFormat('es-PE', {
  timeZone: 'America/Lima',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

/** Cotización o nota de venta para el cliente, en A5. No reemplaza a la boleta. */
export function crearVentaPdf(venta: VentaCompleta): Promise<Buffer> {
  const cotizacion = venta.estado === 'COTIZACION';
  const doc = new PDFDocument({
    size: 'A5',
    margin: MARGEN,
    info: {
      Title: `${cotizacion ? 'Cotización' : 'Nota de venta'} ${numeroVenta(venta.numero)}`,
      Author: 'Óptica Ares Vision',
    },
  });
  const web = leerConfig().WEB_ORIGIN.replace(/^https?:\/\//, '');
  const listo = aBuffer(doc);
  const { linea, dato, raya, encabezado } = lienzo(doc);
  const ancho = doc.page.width - MARGEN * 2;
  const derecha = MARGEN + ancho;
  const fin = doc.page.height - 56;

  encabezado(
    `${cotizacion ? 'Cotización' : 'Nota de venta'} ${numeroVenta(venta.numero)}`,
    `Fecha: ${enLima.format(venta.fecha)}`,
    venta.sede.direccion,
  );
  const { paciente } = venta;
  dato(
    'Cliente',
    paciente ? `${paciente.nombres} ${paciente.apellidos}` : 'Mostrador',
    MARGEN,
    80,
    ancho / 2,
  );
  if (paciente) {
    dato(
      'Documento',
      `${DOCUMENTOS[paciente.tipoDocumento]} ${paciente.numeroDocumento}`,
      MARGEN + ancho / 2 + 8,
      80,
      ancho / 2 - 8,
    );
  }

  let y = 114;
  /** Reserva espacio, y pasa a otra hoja si no alcanza. */
  const reservar = (alto: number) => {
    if (y + alto > fin) {
      doc.addPage();
      y = MARGEN;
    }
  };
  doc.rect(MARGEN, y, ancho, 18).fill(SUAVE);
  const titulo = { tamano: 8.5, color: MARCA };
  linea('Descripción', MARGEN + 5, y + 5, 200, titulo);
  linea('Cant.', derecha - 130, y + 5, 35, { ...titulo, align: 'right' });
  linea('Importe', derecha - 85, y + 5, 80, { ...titulo, align: 'right' });
  y += 24;
  for (const item of venta.lineas) {
    const width = ancho - 145;
    doc.font('Helvetica').fontSize(9.5);
    const alto = doc.heightOfString(item.descripcion, { width });
    reservar(alto + 10);
    linea(String(item.cantidad), derecha - 130, y, 35, { align: 'right' });
    linea(soles(item.importe), derecha - 85, y, 80, { align: 'right' });
    doc.fontSize(9.5).text(item.descripcion, MARGEN + 5, y, { width });
    y += alto + 5;
    raya(y);
    y += 6;
  }

  const total = (nombre: string, monto: string, negrita = false) => {
    reservar(16);
    linea(nombre, derecha - 290, y, 195, { align: 'right', negrita });
    linea(monto, derecha - 90, y, 85, { align: 'right', negrita });
    y += 16;
  };
  y += 4;
  if (venta.descuento.greaterThan(0)) {
    total('Subtotal', soles(venta.subtotal));
    total('Descuento', `- ${soles(venta.descuento)}`);
  }
  total('Total (incluye IGV)', soles(venta.total), true);
  if (venta.devuelto.greaterThan(0)) {
    total('Devuelto', `- ${soles(venta.devuelto)}`);
  }
  for (const pago of venta.pagos) {
    const reembolso = pago.monto.lessThan(0);
    total(
      `${reembolso ? 'Reembolso' : 'Pago'} ${enLima.format(pago.fecha)}: ${METODOS[pago.metodo]}`,
      soles(pago.monto),
    );
  }
  if (!cotizacion && venta.estado !== 'ANULADA') {
    total('Saldo pendiente', soles(venta.saldo), true);
  }

  for (const orden of venta.ordenes) {
    reservar(34);
    y += 8;
    linea(`Código de su pedido: ${orden.codigo}`, MARGEN, y, ancho, {
      negrita: true,
    });
    linea(
      `Fecha de entrega: ${dia(orden.fechaPrometida)}. Consulte su avance en ${web}/pedido`,
      MARGEN,
      y + 14,
      ancho,
      { tamano: 9 },
    );
    y += 26;
  }
  if (cotizacion) {
    reservar(24);
    linea(
      venta.validaHasta < aFecha(hoyEnLima())
        ? `Venció el ${dia(venta.validaHasta)}`
        : `Precios válidos hasta el ${dia(venta.validaHasta)}`,
      MARGEN,
      y + 8,
      ancho,
      { tamano: 9 },
    );
  }
  if (venta.estado === 'ANULADA') {
    reservar(24);
    linea('ANULADA', MARGEN, y + 8, ancho, { negrita: true, tamano: 12 });
  }
  linea(
    `Atendido por ${venta.vendedor.nombre}. Este documento no es un comprobante de pago.`,
    MARGEN,
    doc.page.height - 44,
    ancho,
    { tamano: 7.5, color: TENUE },
  );
  doc.end();
  return listo;
}

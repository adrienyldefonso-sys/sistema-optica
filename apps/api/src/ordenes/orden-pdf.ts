import PDFDocument from 'pdfkit';
import {
  aBuffer,
  dia,
  dioptrias,
  lienzo,
  LINEA,
  MARCA,
  MARGEN,
  milimetros,
  SUAVE,
  TENUE,
  TINTA,
  VISION,
} from '../comun/pdf.js';
import { numeroVenta } from '../ventas/numero.js';
import type { OrdenCompleta } from './ordenes.service.js';

/** Hoja A5 para el taller o el laboratorio (RF-40). No lleva importes ni teléfono. */
export function crearOrdenPdf(orden: OrdenCompleta): Promise<Buffer> {
  const { receta, venta, lunas } = orden;
  const paciente = venta.paciente!;
  const doc = new PDFDocument({
    size: 'A5',
    layout: 'landscape',
    margin: MARGEN,
    info: { Title: `Orden ${orden.codigo}`, Author: 'Óptica Ares Vision' },
  });
  const listo = aBuffer(doc);
  const { linea, dato, raya, encabezado } = lienzo(doc);
  const ancho = doc.page.width - MARGEN * 2;
  const cuarto = ancho / 4;

  encabezado(
    `${orden.garantia ? 'Garantía' : 'Orden de trabajo'} ${orden.codigo}`,
    `Venta ${numeroVenta(venta.numero)}`,
    venta.sede.direccion,
  );

  dato(
    'Paciente',
    `${paciente.nombres} ${paciente.apellidos}`,
    MARGEN,
    78,
    cuarto * 2 - 8,
  );
  dato(
    'Laboratorio',
    orden.laboratorio?.razonSocial ??
      (lunas.some((l) => l.origen === 'LABORATORIO') ? 'Por definir' : '—'),
    MARGEN + cuarto * 2,
    78,
    cuarto - 8,
  );
  linea('Entregar el', MARGEN + cuarto * 3, 78, cuarto, {
    tamano: 7.5,
    color: TENUE,
  });
  linea(dia(orden.fechaPrometida), MARGEN + cuarto * 3, 87, cuarto, {
    negrita: true,
    tamano: 13,
  });

  // Lunas
  const columnas = [
    'Ojo',
    'Luna',
    'Esfera',
    'Cilindro',
    'Eje',
    'Adición',
    'De dónde',
  ];
  const anchos = [34, 170, 58, 58, 44, 58, ancho - 422];
  const fila = (celdas: string[], y: number, titulo = false) => {
    let x = MARGEN;
    celdas.forEach((celda, i) => {
      linea(celda, x + 5, y, anchos[i] - 8, {
        negrita: !titulo && i === 0,
        tamano: titulo ? 8.5 : 10,
        color: titulo ? MARCA : TINTA,
        align: i >= 2 && i <= 5 ? 'center' : 'left',
      });
      x += anchos[i];
    });
  };
  doc.rect(MARGEN, 114, ancho, 20).fill(SUAVE);
  fila(columnas, 120, true);
  lunas.forEach(({ origen, linea: luna }, i) => {
    const y = 134 + i * 25;
    fila(
      [
        luna.ojo!,
        `${luna.calidad!.nombre}, ${VISION[luna.tipoVision!].toLowerCase()}`,
        dioptrias(luna.esfera),
        dioptrias(luna.cilindro),
        luna.eje === null ? '—' : `${luna.eje}°`,
        dioptrias(luna.adicion),
        origen === 'STOCK' ? 'Stock' : 'Laboratorio',
      ],
      y + 8,
    );
    raya(y + 25);
  });

  // Montaje
  const prisma = (['od', 'oi'] as const).flatMap((ojo) => {
    const [valor, base] = [receta[`${ojo}Prisma`], receta[`${ojo}Base`]];
    return valor && base
      ? [`${ojo.toUpperCase()} ${valor.toNumber()} base ${base.toLowerCase()}`]
      : [];
  });
  dato('DIP de lejos', milimetros(receta.dipLejos), MARGEN, 194, cuarto - 8);
  dato(
    'DIP de cerca',
    milimetros(receta.dipCerca),
    MARGEN + cuarto,
    194,
    cuarto - 8,
  );
  dato(
    'Altura de montaje',
    milimetros(receta.alturaMontaje),
    MARGEN + cuarto * 2,
    194,
    cuarto - 8,
  );
  dato('Prisma', prisma.join(', ') || '—', MARGEN + cuarto * 3, 194, cuarto);
  dato(
    'Montura',
    venta.lineas.map((l) => l.descripcion).join('; ') ||
      (venta.monturaPropia
        ? `Del cliente: ${venta.monturaPropia}`
        : 'No se indicó'),
    MARGEN,
    222,
    ancho,
  );
  if (orden.observaciones) {
    linea('Observaciones', MARGEN, 252, ancho, { tamano: 7.5, color: TENUE });
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor(TINTA)
      .text(orden.observaciones, MARGEN, 262, {
        width: ancho,
        height: 66,
        ellipsis: true,
      });
  }

  // Lo que se firma a mano en el taller.
  ['Montaje', 'Control de calidad', 'Entrega'].forEach((paso, i) => {
    const x = MARGEN + i * (ancho / 3);
    doc
      .moveTo(x, 364)
      .lineTo(x + ancho / 3 - 16, 364)
      .lineWidth(0.75)
      .stroke(LINEA);
    linea(`${paso} (firma y fecha)`, x, 369, ancho / 3 - 16, {
      tamano: 8,
      color: TENUE,
    });
  });
  doc.end();
  return listo;
}

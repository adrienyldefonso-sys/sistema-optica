import PDFDocument from 'pdfkit';
import { deFecha, edad } from '../comun/fechas.js';
import { LOGO } from './logo.js';
import type { RecetaCompleta } from './recetas.service.js';

const MARCA = '#0f4c5c';
const TINTA = '#14262b';
const TENUE = '#566a70';
const LINEA = '#d5dede';
const SUAVE = '#e1edef';

const DOCUMENTOS = {
  DNI: 'DNI',
  CARNE_EXTRANJERIA: 'Carné de extranjería',
  PASAPORTE: 'Pasaporte',
};
const VISION = {
  MONOFOCAL: 'Monofocal',
  BIFOCAL: 'Bifocal',
  PROGRESIVO: 'Progresivo',
  OCUPACIONAL: 'Ocupacional',
};
const BASES = {
  SUPERIOR: 'superior',
  INFERIOR: 'inferior',
  INTERNA: 'interna',
  EXTERNA: 'externa',
};

type Numero = { toNumber(): number } | null;

const dioptrias = (valor: Numero) => {
  if (valor === null) return '—';
  const n = valor.toNumber();
  return `${n > 0 ? '+' : ''}${n.toFixed(2)}`;
};
const milimetros = (valor: Numero) =>
  valor === null ? '—' : `${valor.toNumber()} mm`;
const fecha = (valor: Date) => deFecha(valor).split('-').reverse().join('/');

/** Receta en una hoja A5 horizontal, para imprimir o enviar. */
export function crearRecetaPdf(receta: RecetaCompleta): Promise<Buffer> {
  const { paciente, optometrista } = receta;
  const nombre = `${paciente.nombres} ${paciente.apellidos}`;
  const doc = new PDFDocument({
    size: 'A5',
    layout: 'landscape',
    margin: 32,
    info: { Title: `Receta de ${nombre}`, Author: 'Óptica Ares Vision' },
  });
  const partes: Buffer[] = [];
  const listo = new Promise<Buffer>((resolver, rechazar) => {
    doc.on('data', (parte: Buffer) => partes.push(parte));
    doc.on('end', () => resolver(Buffer.concat(partes)));
    doc.on('error', rechazar);
  });

  const izquierda = 32;
  const ancho = doc.page.width - 64;
  const derecha = izquierda + ancho;

  /** Texto de una línea: lo que no cabe se corta con puntos suspensivos. */
  const linea = (
    texto: string,
    x: number,
    y: number,
    width: number,
    { negrita = false, tamano = 10, color = TINTA, align = 'left' } = {},
  ) =>
    doc
      .font(negrita ? 'Helvetica-Bold' : 'Helvetica')
      .fontSize(tamano)
      .fillColor(color)
      .text(texto, x, y, {
        width,
        height: tamano * 1.2,
        ellipsis: true,
        align: align as 'left' | 'center' | 'right',
      });
  const dato = (
    etiqueta: string,
    valor: string,
    x: number,
    y: number,
    w: number,
  ) => {
    linea(etiqueta, x, y, w, { tamano: 7.5, color: TENUE });
    linea(valor, x, y + 10, w);
  };

  // Encabezado
  doc
    .save()
    .translate(izquierda, 18)
    .scale(34 / LOGO.alto)
    .path(LOGO.trazo)
    .fill(TINTA)
    .restore();
  if (optometrista.sede.direccion) {
    linea(optometrista.sede.direccion, izquierda, 58, 320, {
      tamano: 8,
      color: TENUE,
    });
  }
  linea(
    receta.externa ? 'Transcripción de receta externa' : 'Receta óptica',
    derecha - 220,
    33,
    220,
    { negrita: true, tamano: 12, align: 'right' },
  );
  linea(`Fecha: ${fecha(receta.fecha)}`, derecha - 220, 50, 220, {
    tamano: 9,
    align: 'right',
  });
  doc.moveTo(izquierda, 71).lineTo(derecha, 71).lineWidth(1.5).stroke(MARCA);

  // Paciente
  const documento = `${DOCUMENTOS[paciente.tipoDocumento]} ${paciente.numeroDocumento}`;
  dato('Paciente', nombre, izquierda, 78, 270);
  dato('Documento', documento, izquierda + 285, 78, 165);
  if (paciente.fechaNacimiento) {
    const anios = edad(
      deFecha(paciente.fechaNacimiento),
      deFecha(receta.fecha),
    );
    dato('Edad', `${anios} años`, izquierda + 460, 78, ancho - 460);
  }

  // Graduación
  const columnas = [
    '',
    'Esfera',
    'Cilindro',
    'Eje',
    'Adición',
    'Prisma',
    'A. V.',
  ];
  const anchos = [96, 70, 70, 52, 66, 100, ancho - 454];
  const fila = (celdas: string[], y: number, encabezado = false) => {
    let x = izquierda;
    celdas.forEach((celda, i) => {
      linea(
        celda,
        x + 6,
        !encabezado && i === 0 ? y + 1.5 : y,
        anchos[i] - 12,
        {
          negrita: !encabezado && i === 0,
          tamano: encabezado ? 8.5 : i === 0 ? 9 : 11,
          color: encabezado ? MARCA : TINTA,
          align: i === 0 ? 'left' : 'center',
        },
      );
      x += anchos[i];
    });
  };
  const arriba = 114;
  doc.rect(izquierda, arriba, ancho, 20).fill(SUAVE);
  fila(columnas, arriba + 6, true);
  (['od', 'oi'] as const).forEach((ojo, i) => {
    const y = arriba + 20 + i * 27;
    const prisma = receta[`${ojo}Prisma`];
    const base = receta[`${ojo}Base`];
    const eje = receta[`${ojo}Eje`];
    fila(
      [
        ojo === 'od' ? 'OD (derecho)' : 'OI (izquierdo)',
        dioptrias(receta[`${ojo}Esfera`]),
        dioptrias(receta[`${ojo}Cilindro`]),
        eje === null ? '—' : `${eje}°`,
        dioptrias(receta[`${ojo}Adicion`]),
        prisma && base ? `${prisma.toNumber()} ${BASES[base]}` : '—',
        receta[`${ojo}Agudeza`] ?? '—',
      ],
      y + 8,
    );
    doc
      .moveTo(izquierda, y + 27)
      .lineTo(derecha, y + 27)
      .lineWidth(0.75)
      .stroke(LINEA);
  });

  // Montaje
  const cuarto = ancho / 4;
  const y = 198;
  dato('Tipo de visión', VISION[receta.tipoVision], izquierda, y, cuarto - 8);
  dato(
    'DIP de lejos',
    milimetros(receta.dipLejos),
    izquierda + cuarto,
    y,
    cuarto - 8,
  );
  dato(
    'DIP de cerca',
    milimetros(receta.dipCerca),
    izquierda + cuarto * 2,
    y,
    cuarto - 8,
  );
  dato(
    'Altura de montaje',
    milimetros(receta.alturaMontaje),
    izquierda + cuarto * 3,
    y,
    cuarto - 8,
  );

  if (receta.observaciones) {
    const texto = receta.observaciones;
    linea('Observaciones', izquierda, 232, ancho, {
      tamano: 7.5,
      color: TENUE,
    });
    // Se achica la letra antes que cortar una indicación.
    doc.font('Helvetica').fillColor(TINTA);
    let tamano = 9;
    const alto = () =>
      doc.fontSize(tamano).heightOfString(texto, { width: ancho });
    while (alto() > 100 && tamano > 5) tamano -= 0.5;
    doc.text(texto, izquierda, 242, { width: ancho });
  }

  // Pie
  linea(
    `Control sugerido antes del ${fecha(receta.vence)}`,
    izquierda,
    372,
    260,
    {
      tamano: 9,
    },
  );
  const firma = derecha - 220;
  doc.moveTo(firma, 358).lineTo(derecha, 358).lineWidth(0.75).stroke(TENUE);
  const responsable = receta.externa
    ? `Especialista: ${receta.especialistaExterno}`
    : optometrista.nombre;
  linea(responsable, firma, 363, 220, {
    negrita: true,
    tamano: 9,
    align: 'center',
  });
  linea(
    receta.externa ? `Registrada por ${optometrista.nombre}` : 'Optometrista',
    firma,
    375,
    220,
    { tamano: 8, color: TENUE, align: 'center' },
  );

  doc.end();
  return listo;
}

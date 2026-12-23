import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { ConfiguracionDto } from './web.dto.js';

const ID = 'web';
const INICIAL: ConfiguracionDto = {
  telefono: null,
  whatsapp: null,
  email: null,
  horario: null,
  facebook: null,
  instagram: null,
  tiktok: null,
  mapa: null,
  marcas: ['Angelina Bondone', 'Carlos Rossi', 'Carmen Alfaro', 'Fioralba'],
  duracionCita: 30,
  mostrarPrecios: false,
};

@Injectable()
export class WebService {
  constructor(private readonly prisma: PrismaService) {}

  async configuracion(): Promise<ConfiguracionDto> {
    return (
      (await this.prisma.configuracionWeb.findUnique({
        where: { id: ID },
        omit: { id: true },
      })) ?? INICIAL
    );
  }

  guardar(datos: ConfiguracionDto) {
    return this.prisma.transaccion((tx) =>
      tx.configuracionWeb.upsert({
        where: { id: ID },
        create: { id: ID, ...datos },
        update: datos,
        omit: { id: true },
      }),
    );
  }

  /** Lo que la web muestra de la óptica. */
  async optica() {
    const [configuracion, sedes] = await Promise.all([
      this.configuracion(),
      this.prisma.sede.findMany({
        where: { activa: true },
        select: { id: true, nombre: true, direccion: true },
        orderBy: { nombre: 'asc' },
      }),
    ]);
    const { duracionCita: _, mostrarPrecios: __, ...datos } = configuracion;
    return { ...datos, sedes };
  }

  /** Calidades activas y monturas con stock. Nunca costos ni cantidades. */
  async catalogo() {
    const [{ mostrarPrecios }, lunas, monturas] = await Promise.all([
      this.configuracion(),
      this.prisma.calidadLuna.findMany({
        where: { activa: true },
        select: { id: true, nombre: true, material: true, tratamientos: true },
        orderBy: { nombre: 'asc' },
      }),
      this.prisma.articulo.findMany({
        where: {
          tipo: 'MONTURA',
          activo: true,
          stock: { gt: 0 },
          sede: { activa: true },
        },
        // La misma montura en dos sedes se muestra una vez.
        distinct: ['marca', 'modelo', 'color', 'talla'],
        select: {
          id: true,
          marca: true,
          modelo: true,
          color: true,
          material: true,
          talla: true,
          precio: true,
        },
        orderBy: [{ marca: 'asc' }, { modelo: 'asc' }, { color: 'asc' }],
        take: 200,
      }),
    ]);
    return {
      lunas,
      monturas: monturas.map(({ precio, ...montura }) => ({
        ...montura,
        precio: mostrarPrecios ? precio : null,
      })),
    };
  }

  /** Estado de un pedido para quien tiene su código; nada que diga de quién es. */
  async pedido(codigo: string) {
    const orden = await this.prisma.ordenTrabajo.findFirst({
      where: { codigo, estado: { not: 'ANULADA' } },
      select: {
        codigo: true,
        estado: true,
        fechaPrometida: true,
        fechaEntrega: true,
      },
    });
    if (!orden) {
      throw new NotFoundException(
        'No encontramos un pedido con ese código. Revisa que esté bien escrito.',
      );
    }
    return orden;
  }
}

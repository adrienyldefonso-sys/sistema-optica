import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { aFecha, hoyEnLima } from '../comun/fechas.js';
import { paginas } from '../comun/paginas.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { EstadoOrden, OrigenLuna } from '../generated/prisma/enums.js';
import { coincide } from '../pacientes/pacientes.service.js';
import { tienePermiso } from '../permisos/matriz.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';
import { nuevoCodigo } from './codigo.js';
import { estadosSiguientes, TERMINADAS } from './estados.js';
import { crearOrdenPdf } from './orden-pdf.js';
import type {
  CambiarEstadoDto,
  CostosDto,
  EditarOrdenDto,
  FiltrosOrdenesDto,
} from './ordenes.dto.js';

const POR_PAGINA = 30;

const paciente = {
  select: {
    id: true,
    nombres: true,
    apellidos: true,
    telefono: true,
    tipoDocumento: true,
    numeroDocumento: true,
  },
} as const;
const lineaDeLuna = {
  select: {
    id: true,
    descripcion: true,
    ojo: true,
    esfera: true,
    cilindro: true,
    eje: true,
    adicion: true,
    tipoVision: true,
    calidad: { select: { nombre: true } },
  },
} as const;

const enLista = {
  id: true,
  codigo: true,
  estado: true,
  garantia: true,
  creadaEn: true,
  fechaPrometida: true,
  fechaEntrega: true,
  laboratorio: { select: { id: true, razonSocial: true } },
  venta: { select: { id: true, numero: true, paciente } },
  lunas: { select: { origen: true } },
} satisfies Prisma.OrdenTrabajoSelect;

const detalle = {
  ...enLista,
  observaciones: true,
  receta: true,
  venta: {
    select: {
      id: true,
      numero: true,
      saldo: true,
      monturaPropia: true,
      paciente,
      sede: { select: { nombre: true, direccion: true } },
      vendedor: { select: { nombre: true } },
      lineas: {
        where: { articulo: { tipo: 'MONTURA' } },
        select: { id: true, descripcion: true },
        orderBy: { posicion: 'asc' },
      },
    },
  },
  lunas: {
    select: { id: true, origen: true, linea: lineaDeLuna },
    orderBy: { linea: { posicion: 'asc' } },
  },
  eventos: {
    select: {
      id: true,
      estado: true,
      nota: true,
      fecha: true,
      usuario: { select: { nombre: true } },
    },
    orderBy: { fecha: 'desc' },
  },
} satisfies Prisma.OrdenTrabajoSelect;

export type OrdenCompleta = Prisma.OrdenTrabajoGetPayload<{
  select: typeof detalle;
}>;

type NuevaOrden = {
  ventaId: string;
  recetaId: string;
  usuarioId: string;
  garantia?: boolean;
  fechaPrometida: string;
  laboratorioId?: string | null;
  observaciones?: string | null;
  lunas: { lineaId: string; origen: OrigenLuna }[];
};

@Injectable()
export class OrdenesService {
  constructor(private readonly prisma: PrismaService) {}

  async listar({ sedeId }: UsuarioSesion, filtros: FiltrosOrdenesDto) {
    const { estado, atrasadas, pagina } = filtros;
    const buscar = filtros.buscar.trim();
    const where: Prisma.OrdenTrabajoWhereInput = {
      venta: { sedeId },
      AND: [
        atrasadas ? atrasada() : {},
        estado
          ? { estado }
          : buscar
            ? {}
            : { estado: { notIn: ['ENTREGADA', 'ANULADA'] } },
        buscar
          ? {
              OR: [
                { codigo: { contains: buscar.toUpperCase() } },
                { venta: { paciente: coincide(buscar) } },
              ],
            }
          : {},
      ],
    };
    const cerradas = estado === 'ENTREGADA' || estado === 'ANULADA';
    const [total, ordenes, porEstado, totalAtrasadas] = await Promise.all([
      this.prisma.ordenTrabajo.count({ where }),
      this.prisma.ordenTrabajo.findMany({
        where,
        select: enLista,
        // Lo que falta, por urgencia; lo terminado, lo último primero.
        orderBy: [
          { fechaPrometida: cerradas ? 'desc' : 'asc' },
          { creadaEn: cerradas ? 'desc' : 'asc' },
        ],
        skip: (pagina - 1) * POR_PAGINA,
        take: POR_PAGINA,
      }),
      this.prisma.ordenTrabajo.groupBy({
        by: ['estado'],
        where: { venta: { sedeId } },
        _count: true,
      }),
      this.prisma.ordenTrabajo.count({
        where: { venta: { sedeId }, ...atrasada() },
      }),
    ]);
    return {
      total,
      pagina,
      paginas: paginas(total, POR_PAGINA),
      ordenes,
      resumen: {
        atrasadas: totalAtrasadas,
        porEstado: Object.fromEntries(
          porEstado.map((e) => [e.estado, e._count]),
        ) as Partial<Record<EstadoOrden, number>>,
      },
    };
  }

  laboratorios() {
    return this.prisma.proveedor.findMany({
      where: { tipo: 'LABORATORIO' },
      select: { id: true, razonSocial: true },
      orderBy: { razonSocial: 'asc' },
    });
  }

  async obtener(usuario: UsuarioSesion, id: string) {
    const orden = await this.completa(usuario, id);
    const { saldo, ...venta } = orden.venta;
    return {
      ...orden,
      // Los importes son solo para quien trabaja con ventas.
      venta: tienePermiso(usuario.rol, 'ventas', 'ver')
        ? { ...venta, saldo }
        : venta,
      siguientes: estadosSiguientes(orden.estado, orden.lunas),
    };
  }

  async pdf(usuario: UsuarioSesion, id: string) {
    const orden = await this.completa(usuario, id);
    return { orden, contenido: await crearOrdenPdf(orden) };
  }

  /** Dentro de la transacción de la venta o de la garantía que la origina. */
  crear(tx: Tx, { usuarioId, lunas, fechaPrometida, ...datos }: NuevaOrden) {
    return tx.ordenTrabajo.create({
      data: {
        ...datos,
        codigo: nuevoCodigo(),
        fechaPrometida: aFecha(fechaPrometida),
        lunas: { create: lunas },
        eventos: { create: { estado: 'REGISTRADA', usuarioId } },
      },
    });
  }

  async editar(usuario: UsuarioSesion, id: string, data: EditarOrdenDto) {
    await this.prisma.transaccion(async (tx) => {
      const { estado } = await this.bloquear(tx, usuario, id);
      if (estado === 'ENTREGADA' || estado === 'ANULADA') {
        throw new ConflictException('Esta orden ya está cerrada.');
      }
      await tx.ordenTrabajo.update({ where: { id }, data });
    });
    return this.obtener(usuario, id);
  }

  async cambiarEstado(
    usuario: UsuarioSesion,
    id: string,
    { estado, nota }: CambiarEstadoDto,
  ) {
    await this.prisma.transaccion(async (tx) => {
      const orden = await this.bloquear(tx, usuario, id);
      if (!estadosSiguientes(orden.estado, orden.lunas).includes(estado)) {
        throw new ConflictException(
          'La orden no puede pasar a ese estado. Recarga la página para ver en cuál está.',
        );
      }
      // El saldo se cobra al entregar; dar crédito lo decide el administrador.
      if (
        estado === 'ENTREGADA' &&
        orden.venta.saldo.greaterThan(0) &&
        usuario.rol !== 'ADMINISTRADOR'
      ) {
        throw new ConflictException(
          `Falta cobrar S/ ${orden.venta.saldo.toFixed(2)}. Solo el administrador puede entregar con saldo pendiente.`,
        );
      }
      await this.pasarA(tx, usuario, id, estado, nota);
    });
    return this.obtener(usuario, id);
  }

  pasarA(
    tx: Tx,
    { id: usuarioId }: UsuarioSesion,
    id: string,
    estado: EstadoOrden,
    nota?: string | null,
  ) {
    return tx.ordenTrabajo.update({
      where: { id },
      data: {
        estado,
        fechaEntrega: estado === 'ENTREGADA' ? new Date() : null,
        eventos: { create: { estado, nota, usuarioId } },
      },
    });
  }

  /** Lo que cobró el laboratorio por cada luna, para calcular el margen. */
  async fijarCostos(usuario: UsuarioSesion, id: string, { costos }: CostosDto) {
    await this.prisma.transaccion(async (tx) => {
      const { garantia, lunas } = await this.bloquear(tx, usuario, id);
      if (garantia) {
        throw new BadRequestException(
          'Una garantía no cambia el costo de la venta.',
        );
      }
      const deLaboratorio = new Set(
        lunas.filter((l) => l.origen === 'LABORATORIO').map((l) => l.lineaId),
      );
      for (const { lineaId, costoUnitario } of costos) {
        if (!deLaboratorio.has(lineaId)) {
          throw new BadRequestException(
            'Solo las lunas de laboratorio de esta orden llevan ese costo.',
          );
        }
        await tx.ventaLinea.update({
          where: { id: lineaId },
          data: { costoUnitario },
        });
      }
    });
    return this.costos(usuario, id);
  }

  async costos({ sedeId }: UsuarioSesion, id: string) {
    const { lunas } = await this.prisma.ordenTrabajo.findUniqueOrThrow({
      where: { id, venta: { sedeId } },
      select: {
        lunas: {
          where: { origen: 'LABORATORIO' },
          select: { linea: { select: { id: true, costoUnitario: true } } },
        },
      },
    });
    return lunas.map(({ linea }) => ({
      lineaId: linea.id,
      costoUnitario: linea.costoUnitario,
    }));
  }

  private completa({ sedeId }: UsuarioSesion, id: string) {
    return this.prisma.ordenTrabajo.findUniqueOrThrow({
      where: { id, venta: { sedeId } },
      select: detalle,
    });
  }

  /** Bloquea la venta y luego la orden, en el mismo orden que VentasService. */
  private async bloquear(tx: Tx, { sedeId }: UsuarioSesion, id: string) {
    await tx.$queryRaw`
      SELECT 1 FROM "Venta" WHERE "id" = (
        SELECT "ventaId" FROM "OrdenTrabajo" WHERE "id" = ${id}
      ) FOR UPDATE`;
    return tx.ordenTrabajo.findUniqueOrThrow({
      where: { id, venta: { sedeId } },
      select: {
        estado: true,
        garantia: true,
        lunas: { select: { origen: true, lineaId: true } },
        venta: { select: { saldo: true } },
      },
    });
  }
}

const atrasada = () =>
  ({
    fechaPrometida: { lt: aFecha(hoyEnLima()) },
    estado: { notIn: TERMINADAS },
  }) satisfies Prisma.OrdenTrabajoWhereInput;

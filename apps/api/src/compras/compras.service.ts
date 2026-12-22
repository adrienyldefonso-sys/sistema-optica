import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { aFecha } from '../comun/fechas.js';
import { palabras } from '../comun/texto.js';
import { paginas } from '../comun/paginas.js';
import { Prisma } from '../generated/prisma/client.js';
import type { EstadoOrdenCompra } from '../generated/prisma/enums.js';
import type { MatrizDto } from '../inventario/inventario.dto.js';
import { KardexService } from '../inventario/kardex.service.js';
import { claveMedida, textoMedida } from '../inventario/medidas.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';
import {
  type ArticulosCompraDto,
  type BuscarArticulosDto,
  type CierreDto,
  type DatosCompraDto,
  type FiltrosComprasDto,
  type LunasCompraDto,
  POR_PAGINA,
  type RecepcionDto,
} from './compras.dto.js';

/** Estados en los que todavía puede llegar mercadería. */
const EN_CAMINO: EstadoOrdenCompra[] = ['PENDIENTE', 'PARCIAL'];

const articulo = {
  id: true,
  tipo: true,
  marca: true,
  modelo: true,
  color: true,
  talla: true,
  graduacion: true,
  codigoBarras: true,
  porLote: true,
} satisfies Prisma.ArticuloSelect;

const cabecera = {
  id: true,
  numero: true,
  estado: true,
  fechaEsperada: true,
  observaciones: true,
  creadaEn: true,
  pedidaEn: true,
  cerradaEn: true,
  motivoCierre: true,
  proveedor: { select: { id: true, razonSocial: true, ruc: true } },
} satisfies Prisma.OrdenCompraSelect;

type Totales = {
  ordenId: string;
  unidades: number;
  recibidas: number;
  total: string;
};

export type CompraCompleta = Awaited<ReturnType<ComprasService['obtener']>>;

/** Nombre del producto de una línea, para mensajes y documentos. */
export function nombreDe({
  lunaVariante: luna,
  articulo: a,
}: {
  lunaVariante: { esfera: unknown; cilindro: unknown } | null;
  articulo: {
    marca: string;
    modelo: string;
    color: string | null;
    talla: string | null;
    graduacion: string | null;
  } | null;
}) {
  if (a) {
    return [a.marca, a.modelo, a.color, a.talla, a.graduacion]
      .filter(Boolean)
      .join(' ');
  }
  return `la luna ${textoMedida({
    esfera: Number(luna?.esfera),
    cilindro: Number(luna?.cilindro),
  })}`;
}

@Injectable()
export class ComprasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly kardex: KardexService,
  ) {}

  async listar(
    { sedeId }: UsuarioSesion,
    { pagina, ...filtros }: FiltrosComprasDto,
  ) {
    const where = { ...filtros, sedeId };
    const [total, ordenes] = await Promise.all([
      this.prisma.ordenCompra.count({ where }),
      this.prisma.ordenCompra.findMany({
        where,
        select: cabecera,
        orderBy: { numero: 'desc' },
        skip: (pagina - 1) * POR_PAGINA,
        take: POR_PAGINA,
      }),
    ]);
    const totales = await this.totales(ordenes.map((o) => o.id));
    return {
      total,
      pagina,
      paginas: paginas(total, POR_PAGINA),
      registros: ordenes.map((o) => ({ ...o, ...totales(o.id) })),
    };
  }

  async obtener({ sedeId }: UsuarioSesion, id: string) {
    const [orden, totales] = await Promise.all([
      this.prisma.ordenCompra.findUniqueOrThrow({
        where: { id, sedeId },
        select: {
          ...cabecera,
          sede: { select: { nombre: true, direccion: true } },
          creadaPor: { select: { nombre: true } },
          cerradaPor: { select: { nombre: true } },
          lineas: {
            select: {
              id: true,
              cantidad: true,
              recibido: true,
              costoUnitario: true,
              lunaVariante: {
                select: {
                  id: true,
                  calidadId: true,
                  tipoVision: true,
                  esfera: true,
                  cilindro: true,
                  calidad: { select: { nombre: true } },
                },
              },
              articulo: { select: articulo },
            },
            orderBy: [
              { lunaVariante: { calidad: { nombre: 'asc' } } },
              { lunaVariante: { tipoVision: 'asc' } },
              { lunaVariante: { esfera: 'desc' } },
              { lunaVariante: { cilindro: 'desc' } },
              { articulo: { marca: 'asc' } },
              { articulo: { modelo: 'asc' } },
              { articulo: { color: 'asc' } },
            ],
          },
          recepciones: {
            select: {
              id: true,
              documento: true,
              fecha: true,
              usuario: { select: { nombre: true } },
              lineas: { select: { cantidad: true, costoUnitario: true } },
            },
            orderBy: { fecha: 'desc' },
          },
        },
      }),
      this.totales([id]),
    ]);
    return {
      ...orden,
      ...totales(id),
      recepciones: orden.recepciones.map(({ lineas, ...recepcion }) => ({
        ...recepcion,
        unidades: lineas.reduce((suma, l) => suma + l.cantidad, 0),
        total: lineas
          .reduce(
            (suma, l) => suma.plus(l.costoUnitario.times(l.cantidad)),
            new Prisma.Decimal(0),
          )
          .toFixed(2),
      })),
    };
  }

  crear({ id: creadaPorId, sedeId }: UsuarioSesion, datos: DatosCompraDto) {
    return this.prisma.transaccion(async (tx) => {
      await this.exigirProveedorActivo(tx, datos.proveedorId);
      return tx.ordenCompra.create({
        data: { ...this.datos(datos), creadaPorId, sedeId },
        select: cabecera,
      });
    });
  }

  async editar(usuario: UsuarioSesion, id: string, datos: DatosCompraDto) {
    await this.prisma.transaccion(async (tx) => {
      await this.bloquear(tx, usuario, id, ['BORRADOR']);
      await this.exigirProveedorActivo(tx, datos.proveedorId);
      await tx.ordenCompra.update({ where: { id }, data: this.datos(datos) });
    });
    return this.obtener(usuario, id);
  }

  async ponerLunas(
    usuario: UsuarioSesion,
    id: string,
    { calidadId, tipoVision, lineas }: LunasCompraDto,
  ) {
    const producto = { sedeId: usuario.sedeId, calidadId, tipoVision };
    await this.prisma.transaccion(async (tx) => {
      await this.bloquear(tx, usuario, id, ['BORRADOR']);
      const calidad = await tx.calidadLuna.findUniqueOrThrow({
        where: { id: calidadId },
      });
      if (lineas.length > 0 && !calidad.activa) {
        throw new BadRequestException(
          `La calidad ${calidad.nombre} está inactiva`,
        );
      }
      await tx.ordenCompraLinea.deleteMany({
        where: { ordenId: id, lunaVariante: producto },
      });
      if (lineas.length === 0) return;
      const ids = await this.kardex.asegurarVariantes(tx, producto, lineas);
      await tx.ordenCompraLinea.createMany({
        data: lineas.map((linea) => ({
          ordenId: id,
          lunaVarianteId: ids.get(claveMedida(linea))!,
          cantidad: linea.cantidad,
          costoUnitario: linea.costoUnitario,
        })),
      });
    });
    return this.obtener(usuario, id);
  }

  /** Artículos para agregar a una orden; sin búsqueda, los que hay que reponer. */
  articulos({ sedeId }: UsuarioSesion, { buscar }: BuscarArticulosDto) {
    const buscadas = palabras(buscar);
    return this.prisma.articulo.findMany({
      where: {
        sedeId,
        activo: true,
        ...(buscadas.length > 0
          ? { AND: buscadas.map((p) => ({ busqueda: { contains: p } })) }
          : {
              stockMinimo: { gt: 0 },
              stock: { lte: this.prisma.articulo.fields.stockMinimo },
            }),
      },
      select: {
        ...articulo,
        stock: true,
        stockMinimo: true,
        costoPromedio: true,
      },
      orderBy: [{ marca: 'asc' }, { modelo: 'asc' }, { color: 'asc' }],
      take: 100,
    });
  }

  async ponerArticulos(
    usuario: UsuarioSesion,
    id: string,
    { lineas }: ArticulosCompraDto,
  ) {
    await this.prisma.transaccion(async (tx) => {
      await this.bloquear(tx, usuario, id, ['BORRADOR']);
      const ids = [...new Set(lineas.map((l) => l.articuloId))];
      const articulos = await tx.articulo.count({
        where: { id: { in: ids }, sedeId: usuario.sedeId, activo: true },
      });
      if (articulos !== lineas.length) {
        throw new BadRequestException(
          'Un artículo está repetido, inactivo o no es de esta sede',
        );
      }
      await tx.ordenCompraLinea.deleteMany({
        where: { ordenId: id, articuloId: { in: ids } },
      });
      await tx.ordenCompraLinea.createMany({
        data: lineas
          .filter((l) => l.cantidad > 0)
          .map((linea) => ({ ...linea, ordenId: id })),
      });
    });
    return this.obtener(usuario, id);
  }

  /** La orden ya se envió al proveedor: deja de poder editarse. */
  async pedir(usuario: UsuarioSesion, id: string) {
    await this.prisma.transaccion(async (tx) => {
      const orden = await this.bloquear(tx, usuario, id, ['BORRADOR']);
      await this.exigirProveedorActivo(tx, orden.proveedorId);
      if (!(await tx.ordenCompraLinea.count({ where: { ordenId: id } }))) {
        throw new BadRequestException('La orden todavía no tiene productos');
      }
      await tx.ordenCompra.update({
        where: { id },
        data: { estado: 'PENDIENTE', pedidaEn: new Date() },
      });
    });
    return this.obtener(usuario, id);
  }

  /** Registra lo que llegó, completo o en parte, y lo ingresa al kardex. */
  async recibir(usuario: UsuarioSesion, id: string, datos: RecepcionDto) {
    await this.prisma.transaccion(async (tx) => {
      const orden = await this.bloquear(tx, usuario, id, EN_CAMINO);
      const lineas = new Map(
        (
          await tx.ordenCompraLinea.findMany({
            where: { ordenId: id },
            include: { lunaVariante: true, articulo: true },
          })
        ).map((l) => [l.id, l]),
      );
      const recibidas = datos.lineas.map((entrega) => {
        const linea = lineas.get(entrega.lineaId);
        if (!linea) {
          throw new BadRequestException('Un producto no es de esta orden');
        }
        const falta = linea.cantidad - linea.recibido;
        if (entrega.cantidad > falta) {
          throw new BadRequestException(
            `De ${nombreDe(linea)} faltan ${falta} y escribiste ${entrega.cantidad}: lo que llegó de más regístralo como un ingreso aparte en Inventario`,
          );
        }
        if (linea.articulo?.porLote && !entrega.lote) {
          throw new BadRequestException(
            `${nombreDe(linea)} se lleva por lote: escribe el lote y su vencimiento`,
          );
        }
        linea.recibido += entrega.cantidad;
        return { ...entrega, linea };
      });

      await tx.recepcion.create({
        data: {
          ordenId: id,
          documento: datos.documento,
          usuarioId: usuario.id,
          lineas: {
            createMany: {
              data: recibidas.map((r) => ({
                lineaId: r.lineaId,
                cantidad: r.cantidad,
                costoUnitario: r.costoUnitario,
              })),
            },
          },
        },
      });
      await tx.$executeRaw`
        UPDATE "OrdenCompraLinea" l SET "recibido" = l."recibido" + r.cantidad
        FROM unnest(
          ${recibidas.map((r) => r.lineaId)}::text[],
          ${recibidas.map((r) => r.cantidad)}::int[]
        ) AS r(id, cantidad)
        WHERE l."id" = r.id`;
      const ingreso = (r: (typeof recibidas)[number]) => ({
        tipo: 'INGRESO' as const,
        cantidad: r.cantidad,
        costoUnitario: r.costoUnitario,
        proveedorId: orden.proveedorId,
        documento: datos.documento,
        motivo: `Orden de compra ${orden.numero}`,
      });
      await this.kardex.registrar(
        tx,
        recibidas.flatMap((r) =>
          r.linea.lunaVarianteId
            ? { ...ingreso(r), lunaVarianteId: r.linea.lunaVarianteId }
            : [],
        ),
      );
      await this.kardex.registrarArticulos(
        tx,
        recibidas.flatMap((r) =>
          r.linea.articulo
            ? {
                ...ingreso(r),
                articuloId: r.linea.articulo.id,
                lote:
                  r.linea.articulo.porLote && r.lote
                    ? { codigo: r.lote.codigo, vence: aFecha(r.lote.vence) }
                    : undefined,
              }
            : [],
        ),
      );
      const completa = [...lineas.values()].every(
        (l) => l.recibido === l.cantidad,
      );
      await tx.ordenCompra.update({
        where: { id },
        data: { estado: completa ? 'RECIBIDA' : 'PARCIAL' },
      });
    });
    return this.obtener(usuario, id);
  }

  /** Lo que falta ya no llegará. Si no llegó nada, la orden queda anulada. */
  async cerrar(usuario: UsuarioSesion, id: string, { motivo }: CierreDto) {
    await this.prisma.transaccion(async (tx) => {
      const { estado } = await this.bloquear(tx, usuario, id, [
        'BORRADOR',
        ...EN_CAMINO,
      ]);
      await tx.ordenCompra.update({
        where: { id },
        data: {
          estado: estado === 'PARCIAL' ? 'CERRADA' : 'ANULADA',
          cerradaPorId: usuario.id,
          cerradaEn: new Date(),
          motivoCierre: motivo,
        },
      });
    });
    return this.obtener(usuario, id);
  }

  /**
   * Medidas en su mínimo o por debajo, contando lo que ya está pedido, y cuántas
   * unidades pedir para quedar con el doble del mínimo.
   */
  async sugerencias({ sedeId }: UsuarioSesion, producto: MatrizDto) {
    const lunas = await this.prisma.lunaVariante.findMany({
      where: { ...producto, sedeId, stockMinimo: { gt: 0 } },
      select: {
        esfera: true,
        cilindro: true,
        stockActual: true,
        stockMinimo: true,
        costoPromedio: true,
        lineasCompra: {
          where: { orden: { estado: { in: EN_CAMINO } } },
          select: { cantidad: true, recibido: true },
        },
      },
    });
    return lunas.flatMap(({ lineasCompra, ...luna }) => {
      const enCamino = lineasCompra.reduce(
        (suma, l) => suma + l.cantidad - l.recibido,
        0,
      );
      const habra = luna.stockActual + enCamino;
      return habra > luna.stockMinimo
        ? []
        : { ...luna, enCamino, cantidad: luna.stockMinimo * 2 - habra };
    });
  }

  private datos({ fechaEsperada, ...datos }: DatosCompraDto) {
    return {
      ...datos,
      fechaEsperada: fechaEsperada ? aFecha(fechaEsperada) : null,
    };
  }

  private async totales(ids: string[]) {
    const filas = await this.prisma.$queryRaw<Totales[]>`
      SELECT "ordenId", sum("cantidad")::int AS "unidades",
        sum("recibido")::int AS "recibidas",
        sum("cantidad" * "costoUnitario")::text AS "total"
      FROM "OrdenCompraLinea" WHERE "ordenId" = ANY(${ids}::text[])
      GROUP BY "ordenId"`;
    const porOrden = new Map(
      filas.map(({ ordenId, ...totales }) => [ordenId, totales]),
    );
    return (id: string) =>
      porOrden.get(id) ?? { unidades: 0, recibidas: 0, total: '0.00' };
  }

  private async exigirProveedorActivo(tx: Tx, id: string) {
    const { activo, razonSocial } = await tx.proveedor.findUniqueOrThrow({
      where: { id },
    });
    if (!activo) {
      throw new BadRequestException(
        `El proveedor ${razonSocial} está inactivo`,
      );
    }
  }

  private async bloquear(
    tx: Tx,
    { sedeId }: UsuarioSesion,
    id: string,
    estados: EstadoOrdenCompra[],
  ) {
    await tx.$queryRaw`
      SELECT 1 FROM "OrdenCompra" WHERE "id" = ${id} FOR UPDATE`;
    const orden = await tx.ordenCompra.findUniqueOrThrow({
      where: { id, sedeId },
    });
    if (!estados.includes(orden.estado)) {
      throw new ConflictException(
        'La orden cambió de estado y ya no permite esta operación',
      );
    }
    return orden;
  }
}

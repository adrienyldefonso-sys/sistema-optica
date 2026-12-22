import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { aFecha, hoyEnLima } from '../comun/fechas.js';
import { paginas } from '../comun/paginas.js';
import { palabras } from '../comun/texto.js';
import type { Prisma } from '../generated/prisma/client.js';
import { KardexService } from '../inventario/kardex.service.js';
import { tienePermiso } from '../permisos/matriz.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';
import type {
  ConteoArticuloDto,
  CrearArticuloDto,
  EditarArticuloDto,
  EtiquetasDto,
  FiltrosArticulosDto,
  IngresoArticuloDto,
  SalidaArticuloDto,
} from './articulos.dto.js';
import { crearEtiquetasPdf } from './etiquetas-pdf.js';

const POR_PAGINA = 30;
/** Con cuántos días de anticipación se avisa que un lote vence. */
const DIAS_AVISO = 60;

/** El costo solo lo ve quien gestiona el inventario. */
const campos = (usuario: UsuarioSesion) =>
  ({
    id: true,
    tipo: true,
    marca: true,
    modelo: true,
    color: true,
    material: true,
    talla: true,
    graduacion: true,
    codigoBarras: true,
    porLote: true,
    stock: true,
    stockMinimo: true,
    precio: true,
    activo: true,
    costoPromedio: tienePermiso(usuario.rol, 'inventario', 'gestionar'),
  }) satisfies Prisma.ArticuloSelect;

@Injectable()
export class ArticulosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly kardex: KardexService,
  ) {}

  async listar(usuario: UsuarioSesion, filtros: FiltrosArticulosDto) {
    const { buscar, tipo, inactivos, pagina } = filtros;
    const where: Prisma.ArticuloWhereInput = {
      sedeId: usuario.sedeId,
      tipo,
      activo: !inactivos,
      AND: palabras(buscar).map((p) => ({ busqueda: { contains: p } })),
    };
    const [total, articulos] = await Promise.all([
      this.prisma.articulo.count({ where }),
      this.prisma.articulo.findMany({
        where,
        select: campos(usuario),
        orderBy: [{ marca: 'asc' }, { modelo: 'asc' }, { numero: 'asc' }],
        skip: (pagina - 1) * POR_PAGINA,
        take: POR_PAGINA,
      }),
    ]);
    return { total, pagina, paginas: paginas(total, POR_PAGINA), articulos };
  }

  /** Artículos en su mínimo o menos, y lotes con unidades que vencen pronto. */
  async alertas(usuario: UsuarioSesion) {
    const limite = aFecha(hoyEnLima());
    limite.setUTCDate(limite.getUTCDate() + DIAS_AVISO);
    const [bajos, porVencer] = await Promise.all([
      this.prisma.articulo.findMany({
        where: {
          sedeId: usuario.sedeId,
          activo: true,
          stockMinimo: { gt: 0 },
          stock: { lte: this.prisma.articulo.fields.stockMinimo },
        },
        select: campos(usuario),
        orderBy: [{ stock: 'asc' }, { marca: 'asc' }, { modelo: 'asc' }],
      }),
      this.prisma.lote.findMany({
        where: {
          articulo: { sedeId: usuario.sedeId },
          stock: { gt: 0 },
          vence: { lte: limite },
        },
        include: { articulo: { select: campos(usuario) } },
        orderBy: { vence: 'asc' },
      }),
    ]);
    return { bajos, porVencer };
  }

  obtener(usuario: UsuarioSesion, id: string) {
    return this.prisma.articulo.findUniqueOrThrow({
      where: { id, sedeId: usuario.sedeId },
      select: {
        ...campos(usuario),
        lotes: { where: { stock: { gt: 0 } }, orderBy: { vence: 'asc' } },
      },
    });
  }

  async movimientos(usuario: UsuarioSesion, id: string, pagina: number) {
    const where = { articulo: { id, sedeId: usuario.sedeId } };
    const [total, registros] = await Promise.all([
      this.prisma.movimientoInventario.count({ where }),
      this.prisma.movimientoInventario.findMany({
        where,
        select: {
          id: true,
          fecha: true,
          tipo: true,
          cantidad: true,
          saldo: true,
          costoUnitario: tienePermiso(usuario.rol, 'inventario', 'gestionar'),
          motivo: true,
          documento: true,
          usuario: { select: { nombre: true } },
          proveedor: { select: { razonSocial: true } },
          lote: { select: { codigo: true } },
        },
        orderBy: { numero: 'desc' },
        skip: (pagina - 1) * POR_PAGINA,
        take: POR_PAGINA,
      }),
    ]);
    return { total, pagina, paginas: paginas(total, POR_PAGINA), registros };
  }

  crear(usuario: UsuarioSesion, { codigoBarras, ...datos }: CrearArticuloDto) {
    const { sedeId } = usuario;
    return this.prisma.transaccion(async (tx) => {
      if (codigoBarras) await this.exigirCodigoLibre(tx, sedeId, codigoBarras);
      const { id, numero } = await tx.articulo.create({
        data: {
          ...datos,
          sedeId,
          // Mientras se conoce el número con que se forma el código interno.
          codigoBarras: codigoBarras || crypto.randomUUID(),
        },
      });
      return tx.articulo.update({
        where: { id },
        data: codigoBarras ? {} : { codigoBarras: codigoInterno(numero) },
        select: campos(usuario),
      });
    });
  }

  editar(
    usuario: UsuarioSesion,
    id: string,
    { codigoBarras, ...datos }: EditarArticuloDto,
  ) {
    const { sedeId } = usuario;
    return this.prisma.transaccion(async (tx) => {
      const { numero } = await tx.articulo.findUniqueOrThrow({
        where: { id, sedeId },
        select: { numero: true },
      });
      const codigo = codigoBarras || codigoInterno(numero);
      await this.exigirCodigoLibre(tx, sedeId, codigo, id);
      return tx.articulo.update({
        where: { id },
        data: { ...datos, codigoBarras: codigo },
        select: campos(usuario),
      });
    });
  }

  async ingresar(
    usuario: UsuarioSesion,
    id: string,
    datos: IngresoArticuloDto,
  ) {
    const { proveedorId, documento, lote, ...resto } = datos;
    await this.prisma.transaccion(async (tx) => {
      const { porLote } = await this.exigir(tx, usuario, id);
      if (lote && !porLote) {
        throw new BadRequestException('Este artículo no se lleva por lote.');
      }
      await this.kardex.registrarArticulos(tx, [
        {
          ...resto,
          articuloId: id,
          tipo: 'INGRESO',
          proveedorId: proveedorId ?? undefined,
          documento: documento ?? undefined,
          motivo: proveedorId ? undefined : 'Inventario inicial',
          lote: lote ?? undefined,
        },
      ]);
    });
    return this.obtener(usuario, id);
  }

  async retirar(
    usuario: UsuarioSesion,
    id: string,
    { cantidad, loteId, ...resto }: SalidaArticuloDto,
  ) {
    await this.prisma.transaccion(async (tx) => {
      await this.exigir(tx, usuario, id);
      await this.kardex.registrarArticulos(tx, [
        {
          ...resto,
          articuloId: id,
          cantidad: -cantidad,
          loteId: loteId ?? undefined,
        },
      ]);
    });
    return this.obtener(usuario, id);
  }

  /** Conteo físico de un artículo o de uno de sus lotes: la diferencia pasa al kardex. */
  async contar(
    usuario: UsuarioSesion,
    id: string,
    { contado, loteId }: ConteoArticuloDto,
  ) {
    await this.prisma.transaccion(async (tx) => {
      await tx.$queryRaw`SELECT 1 FROM "Articulo" WHERE "id" = ${id} FOR UPDATE`;
      const { porLote, stock } = await this.exigir(tx, usuario, id);
      if (porLote && !loteId) {
        throw new BadRequestException('Indica qué lote se contó.');
      }
      const actual = loteId
        ? (
            await tx.lote.findUniqueOrThrow({
              where: { id: loteId, articuloId: id },
            })
          ).stock
        : stock;
      if (contado === actual) return;
      await this.kardex.registrarArticulos(tx, [
        {
          articuloId: id,
          tipo: 'AJUSTE',
          cantidad: contado - actual,
          motivo: 'Inventario físico',
          loteId: loteId ?? undefined,
        },
      ]);
    });
    return this.obtener(usuario, id);
  }

  async etiquetas(usuario: UsuarioSesion, id: string, opciones: EtiquetasDto) {
    const articulo = await this.obtener(usuario, id);
    return { articulo, contenido: await crearEtiquetasPdf(articulo, opciones) };
  }

  private exigir(tx: Tx, { sedeId }: UsuarioSesion, id: string) {
    return tx.articulo.findUniqueOrThrow({
      where: { id, sedeId },
      select: { porLote: true, stock: true },
    });
  }

  private async exigirCodigoLibre(
    tx: Tx,
    sedeId: string,
    codigoBarras: string,
    id?: string,
  ) {
    const otro = await tx.articulo.findUnique({
      where: { sedeId_codigoBarras: { sedeId, codigoBarras } },
    });
    if (otro && otro.id !== id) {
      throw new ConflictException(
        `Ese código de barras ya es de ${otro.marca} ${otro.modelo}.`,
      );
    }
  }
}

const codigoInterno = (numero: number) =>
  `AV${String(numero).padStart(6, '0')}`;

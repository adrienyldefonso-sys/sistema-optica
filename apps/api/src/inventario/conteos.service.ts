import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';
import type { LineasConteoDto, MatrizDto } from './inventario.dto.js';
import { KardexService } from './kardex.service.js';
import { claveMedida } from './medidas.js';

const include = {
  calidad: true,
  creadoPor: { select: { nombre: true } },
  cerradoPor: { select: { nombre: true } },
} satisfies Prisma.ConteoInventarioInclude;

@Injectable()
export class ConteosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly kardex: KardexService,
  ) {}

  listar({ sedeId }: UsuarioSesion) {
    return this.prisma.conteoInventario.findMany({
      where: { sedeId },
      include: { ...include, _count: { select: { lineas: true } } },
      orderBy: { creadoEn: 'desc' },
      take: 100,
    });
  }

  async obtener({ sedeId }: UsuarioSesion, id: string) {
    const conteo = await this.prisma.conteoInventario.findUniqueOrThrow({
      where: { id, sedeId },
      include: {
        ...include,
        lineas: { orderBy: [{ esfera: 'desc' }, { cilindro: 'desc' }] },
      },
    });
    const { calidadId, tipoVision } = conteo;
    const conStock = await this.prisma.lunaVariante.findMany({
      where: { sedeId, calidadId, tipoVision, stockActual: { gt: 0 } },
      select: { esfera: true, cilindro: true, stockActual: true },
      orderBy: [{ esfera: 'desc' }, { cilindro: 'desc' }],
    });
    const contadas = new Set(conteo.lineas.map(claveMedida));
    return {
      ...conteo,
      /** Lunas con stock que nadie contó: el ajuste no las toca. */
      sinContar: conStock.filter((v) => !contadas.has(claveMedida(v))),
    };
  }

  abrir({ id: creadoPorId, sedeId }: UsuarioSesion, producto: MatrizDto) {
    return this.prisma.transaccion(async (tx) => {
      // El bloqueo evita que dos personas abran el mismo conteo a la vez.
      await tx.$queryRaw`
        SELECT 1 FROM "CalidadLuna" WHERE "id" = ${producto.calidadId} FOR UPDATE`;
      const abierto = await tx.conteoInventario.findFirst({
        where: { ...producto, sedeId, estado: 'ABIERTO' },
      });
      if (abierto) {
        throw new ConflictException(
          'Ya hay un conteo abierto de esa calidad y tipo: termínalo o anúlalo primero',
        );
      }
      return tx.conteoInventario.create({
        data: { ...producto, sedeId, creadoPorId },
      });
    });
  }

  async guardar(
    usuario: UsuarioSesion,
    id: string,
    { lineas }: LineasConteoDto,
  ) {
    await this.prisma.transaccion(async (tx) => {
      const conteo = await this.bloquearAbierto(tx, usuario, id);
      const { sedeId, calidadId, tipoVision } = conteo;
      const [previas, variantes] = await Promise.all([
        tx.conteoLinea.findMany({ where: { conteoId: id } }),
        tx.lunaVariante.findMany({ where: { sedeId, calidadId, tipoVision } }),
      ]);
      const previaDe = new Map(previas.map((l) => [claveMedida(l), l]));
      const stockDe = new Map(
        variantes.map((v) => [claveMedida(v), v.stockActual]),
      );
      // Lo que no cambió conserva el stock del momento en que se contó: así las
      // ventas hechas entre el conteo y el ajuste no aparecen como diferencia.
      const cambiadas = lineas.filter(
        (l) => (previaDe.get(claveMedida(l))?.contado ?? null) !== l.contado,
      );
      await tx.conteoLinea.deleteMany({
        where: {
          id: {
            in: cambiadas.flatMap(
              (l) => previaDe.get(claveMedida(l))?.id ?? [],
            ),
          },
        },
      });
      await tx.conteoLinea.createMany({
        data: cambiadas.flatMap(({ esfera, cilindro, contado }) =>
          contado === null
            ? []
            : {
                conteoId: id,
                esfera,
                cilindro,
                contado,
                stockSistema:
                  stockDe.get(claveMedida({ esfera, cilindro })) ?? 0,
              },
        ),
      });
    });
    return this.obtener(usuario, id);
  }

  /** Autoriza el conteo: cada diferencia pasa al kardex como AJUSTE. */
  async aplicar(usuario: UsuarioSesion, id: string) {
    await this.prisma.transaccion(async (tx) => {
      const conteo = await this.bloquearAbierto(tx, usuario, id);
      const { sedeId, calidadId, tipoVision } = conteo;
      const lineas = await tx.conteoLinea.findMany({ where: { conteoId: id } });
      if (lineas.length === 0) {
        throw new BadRequestException('Todavía no se ha contado ninguna luna');
      }
      const diferencias = lineas
        .filter((l) => l.contado !== l.stockSistema)
        .map((l) => ({
          esfera: Number(l.esfera),
          cilindro: Number(l.cilindro),
          cantidad: l.contado - l.stockSistema,
        }));
      if (diferencias.length > 0) {
        const ids = await this.kardex.asegurarVariantes(
          tx,
          { sedeId, calidadId, tipoVision },
          diferencias,
        );
        await this.kardex.registrar(
          tx,
          diferencias.map((d) => ({
            lunaVarianteId: ids.get(claveMedida(d))!,
            tipo: 'AJUSTE',
            cantidad: d.cantidad,
            motivo: 'Inventario físico',
            documento: `Conteo ${id.slice(0, 8)}`,
          })),
        );
      }
      await this.cerrar(tx, usuario, id, 'APLICADO');
    });
    return this.obtener(usuario, id);
  }

  async anular(usuario: UsuarioSesion, id: string) {
    await this.prisma.transaccion(async (tx) => {
      await this.bloquearAbierto(tx, usuario, id);
      await this.cerrar(tx, usuario, id, 'ANULADO');
    });
    return this.obtener(usuario, id);
  }

  private async bloquearAbierto(tx: Tx, { sedeId }: UsuarioSesion, id: string) {
    await tx.$queryRaw`
      SELECT 1 FROM "ConteoInventario" WHERE "id" = ${id} FOR UPDATE`;
    const conteo = await tx.conteoInventario.findUniqueOrThrow({
      where: { id, sedeId },
    });
    if (conteo.estado !== 'ABIERTO') {
      throw new ConflictException('Este conteo ya está cerrado');
    }
    return conteo;
  }

  private cerrar(
    tx: Tx,
    { id: cerradoPorId }: UsuarioSesion,
    id: string,
    estado: 'APLICADO' | 'ANULADO',
  ) {
    return tx.conteoInventario.update({
      where: { id },
      data: { estado, cerradoPorId, cerradoEn: new Date() },
    });
  }
}

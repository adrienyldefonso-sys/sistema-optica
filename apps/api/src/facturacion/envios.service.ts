import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EmisorSunat } from './emisor-sunat.js';

const MINUTO = 60_000;
/** Cuánto se espera una respuesta antes de que otro proceso pueda reintentar. */
const RESERVA = 2 * MINUTO;

/** Lleva los comprobantes pendientes a SUNAT y reintenta los que fallan (RF-35). */
@Injectable()
export class EnviosService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(EnviosService.name);
  private reloj?: NodeJS.Timeout;

  constructor(
    private readonly prisma: PrismaService,
    private readonly emisor: EmisorSunat,
  ) {}

  onApplicationBootstrap() {
    this.reloj = setInterval(() => {
      this.enviarPendientes().catch((error: unknown) =>
        this.logger.error('No se pudieron enviar los pendientes', error),
      );
    }, MINUTO).unref();
  }

  onModuleDestroy() {
    clearInterval(this.reloj);
  }

  /** Los que ya toca enviar, del más antiguo al más reciente. */
  async enviarPendientes() {
    const pendientes = await this.prisma.comprobante.findMany({
      where: {
        estado: 'PENDIENTE',
        modo: this.emisor.modo,
        OR: [{ proximoIntento: null }, { proximoIntento: { lte: new Date() } }],
      },
      select: { id: true, proximoIntento: true },
      orderBy: { emitidoEn: 'asc' },
      take: 50,
    });
    for (const { id, proximoIntento } of pendientes) {
      await this.enviar(id, proximoIntento);
    }
  }

  /**
   * Envía un comprobante pendiente y guarda la respuesta. Con `turno`, solo si
   * nadie más lo tomó desde que se leyó. Un error de envío no se propaga: el
   * comprobante ya está emitido y se reintentará.
   */
  async enviar(id: string, turno?: Date | null) {
    const { count } = await this.prisma.transaccionSistema((tx) =>
      tx.comprobante.updateMany({
        where: {
          id,
          estado: 'PENDIENTE',
          modo: this.emisor.modo,
          ...(turno !== undefined && { proximoIntento: turno }),
        },
        data: {
          intentos: { increment: 1 },
          proximoIntento: new Date(Date.now() + RESERVA),
        },
      }),
    );
    if (count === 0) return;
    const comprobante = await this.prisma.comprobante.findUniqueOrThrow({
      where: { id },
      include: { modifica: true },
    });

    let cambios: Prisma.ComprobanteUpdateManyMutationInput;
    try {
      const { aceptado, mensaje, codigoHash } =
        await this.emisor.enviar(comprobante);
      cambios = {
        estado: aceptado ? 'ACEPTADO' : 'RECHAZADO',
        mensaje,
        codigoHash,
        proximoIntento: null,
        respondidoEn: new Date(),
      };
    } catch (error) {
      this.logger.warn(
        `${comprobante.serie}-${comprobante.numero}: ${String(error)}`,
      );
      // 2, 4, 8… minutos, hasta 6 horas.
      const espera = Math.min(2 ** comprobante.intentos, 360) * MINUTO;
      cambios = {
        mensaje: 'No hubo respuesta del servicio de facturación.',
        proximoIntento: new Date(Date.now() + espera),
      };
    }

    await this.prisma.transaccionSistema(async (tx) => {
      await tx.comprobante.updateMany({
        where: { id, estado: 'PENDIENTE' },
        data: cambios,
      });
      const { modifica } = comprobante;
      if (!modifica || cambios.estado !== 'ACEPTADO') return;
      await tx.$queryRaw`
        SELECT 1 FROM "Comprobante" WHERE "id" = ${modifica.id} FOR UPDATE`;
      const { _sum } = await tx.comprobante.aggregate({
        where: { modificaId: modifica.id, estado: 'ACEPTADO' },
        _sum: { total: true },
      });
      if (new Prisma.Decimal(_sum.total ?? 0).gte(modifica.total)) {
        await tx.comprobante.update({
          where: { id: modifica.id },
          data: { anulado: true },
        });
      }
    });
  }
}

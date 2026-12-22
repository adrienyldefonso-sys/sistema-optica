import {
  Injectable,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import { PrismaPg } from '@prisma/adapter-pg';
import { leerConfig } from '../comun/config.js';
import { type Prisma, PrismaClient } from '../generated/prisma/client.js';

export type Tx = Prisma.TransactionClient;

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(private readonly contexto: AuthenticationContext) {
    super({
      adapter: new PrismaPg({ connectionString: leerConfig().DATABASE_URL }),
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  /**
   * Única forma de escribir en las tablas del negocio: abre una transacción a
   * nombre del usuario de la petición, que la auditoría registra. Escribir
   * fuera de ella falla en la base de datos.
   */
  transaccion<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.como(this.contexto.requireUser().id, fn);
  }

  /** Como `transaccion`, para procesos sin usuario: semilla y tareas programadas. */
  transaccionSistema<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.como('sistema', fn);
  }

  private como<T>(actor: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT set_config('app.usuario_id', ${actor}, true)`;
      return fn(tx);
    });
  }
}

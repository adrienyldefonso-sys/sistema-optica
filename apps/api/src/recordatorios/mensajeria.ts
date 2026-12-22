import { Injectable } from '@nestjs/common';
import type { CanalRecordatorio } from '../generated/prisma/enums.js';

export type Mensaje = {
  canal: CanalRecordatorio;
  destino: string;
  mensaje: string;
};

/**
 * Por dónde salen los mensajes. Para enviar de verdad se agrega una clase con
 * el proveedor de WhatsApp o correo, y se elige con RECORDATORIOS_MODO.
 */
export abstract class Mensajeria {
  /** Lanza un error si no se pudo entregar al proveedor. */
  abstract enviar(mensaje: Mensaje): Promise<'ENVIADO' | 'SIMULADO'>;
}

/** Modo de prueba: no sale ningún mensaje de la óptica. */
@Injectable()
export class MensajeriaDePrueba extends Mensajeria {
  enviar() {
    return Promise.resolve('SIMULADO' as const);
  }
}

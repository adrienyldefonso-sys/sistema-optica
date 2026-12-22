import { Injectable } from '@nestjs/common';
import type { Comprobante } from '../generated/prisma/client.js';
import type { ModoFacturacion } from '../generated/prisma/enums.js';

export type RespuestaSunat = {
  aceptado: boolean;
  mensaje: string;
  codigoHash?: string;
};

/**
 * Quien lleva los comprobantes a SUNAT. Para emitir de verdad se escribe una clase
 * con la API del proveedor (PSE u OSE) que se contrate, con `modo = 'PRODUCCION'`,
 * y se pone en `FacturacionModule` en lugar de `EmisorDePrueba`.
 *
 * - Si no hay respuesta, `enviar` lanza un error: el comprobante sigue pendiente y
 *   se reintenta con el mismo número.
 * - Como un envío puede repetirse, «ese comprobante ya fue registrado» se debe
 *   tratar como aceptado, no como rechazo.
 */
export abstract class EmisorSunat {
  abstract readonly modo: ModoFacturacion;
  abstract enviar(
    comprobante: Comprobante & { modifica: Comprobante | null },
  ): Promise<RespuestaSunat>;
}

/** Acepta todo sin salir del servidor. Nada de lo que emite vale ante SUNAT. */
@Injectable()
export class EmisorDePrueba extends EmisorSunat {
  readonly modo = 'PRUEBA';

  enviar(): Promise<RespuestaSunat> {
    return Promise.resolve({
      aceptado: true,
      mensaje: 'Aceptado en modo de prueba. No se envió a SUNAT.',
    });
  }
}

import { type ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

export const MINUTO = 60_000;

/**
 * Frena a quien prueba códigos o llena la agenda. La API recibe todo desde el
 * servidor web, que le pasa la dirección del visitante en `x-visitante`.
 */
@Injectable()
export class LimitePorVisitante extends ThrottlerGuard {
  protected getTracker(req: {
    ip?: string;
    headers: Record<string, string | string[] | undefined>;
  }) {
    const visitante = req.headers['x-visitante'];
    return Promise.resolve(
      typeof visitante === 'string' && visitante
        ? visitante.slice(0, 64)
        : (req.ip ?? 'desconocido'),
    );
  }

  protected getErrorMessage(_: ExecutionContext) {
    return Promise.resolve(
      'Hiciste muchas consultas seguidas. Espera un minuto e intenta de nuevo.',
    );
  }
}

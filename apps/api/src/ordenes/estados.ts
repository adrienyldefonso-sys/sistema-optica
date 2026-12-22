import type { EstadoOrden } from '../generated/prisma/enums.js';

/** A qué estados puede pasar una orden (RF-39). Se puede retroceder si algo sale mal en el taller. */
const SIGUIENTES: Record<EstadoOrden, EstadoOrden[]> = {
  REGISTRADA: ['EN_LABORATORIO', 'EN_MONTAJE'],
  EN_LABORATORIO: ['EN_MONTAJE'],
  EN_MONTAJE: ['CONTROL_CALIDAD', 'EN_LABORATORIO'],
  CONTROL_CALIDAD: ['LISTA', 'EN_MONTAJE', 'EN_LABORATORIO'],
  LISTA: ['ENTREGADA', 'CONTROL_CALIDAD'],
  ENTREGADA: [],
  ANULADA: [],
};

export function estadosSiguientes(
  estado: EstadoOrden,
  lunas: { origen: 'STOCK' | 'LABORATORIO' }[],
) {
  const pideLaboratorio = lunas.some((l) => l.origen === 'LABORATORIO');
  return SIGUIENTES[estado].filter(
    // Sin las lunas del laboratorio no hay qué montar.
    (e) => !(estado === 'REGISTRADA' && e === 'EN_MONTAJE' && pideLaboratorio),
  );
}

/** Antes del montaje las lunas siguen enteras y pueden volver al stock. */
export const lunasSinCortar = (estado: EstadoOrden) =>
  estado === 'REGISTRADA' || estado === 'EN_LABORATORIO';

export const TERMINADAS: EstadoOrden[] = ['LISTA', 'ENTREGADA', 'ANULADA'];

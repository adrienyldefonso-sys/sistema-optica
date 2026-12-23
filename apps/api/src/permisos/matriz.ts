import { Rol } from '../generated/prisma/enums.js';

export const MODULOS = [
  'usuarios',
  'sedes',
  'auditoria',
  'pacientes', // datos personales y de contacto
  'clinica', // consultas, historial y recetas
  'inventario', // todo el inventario: salidas, artículos, calidades, precios y costos
  'lunas', // stock de lunas: ingresos, conteos, mínimos y avisos de venta
  'ventas',
  'caja',
  'ordenes',
  'compras',
  'reportes',
  'agenda', // citas y horarios de atención
  'recordatorios',
  'web', // datos que publica la página web
] as const;

export type Modulo = (typeof MODULOS)[number];
/** `gestionar` incluye `ver`. */
export type Accion = 'ver' | 'gestionar';
export type Permisos = Partial<Record<Modulo, Accion>>;

/**
 * Qué puede hacer cada rol. Lo que no aparece está prohibido.
 * RNF-02: solo el optometrista registra datos clínicos; los demás los consultan.
 */
export const PERMISOS: Record<Rol, Permisos> = {
  [Rol.ADMINISTRADOR]: {
    ...Object.fromEntries(MODULOS.map((modulo) => [modulo, 'gestionar'])),
    clinica: 'ver',
  },
  [Rol.OPTOMETRISTA]: {
    pacientes: 'gestionar',
    clinica: 'gestionar',
    inventario: 'ver',
    lunas: 'gestionar',
    ordenes: 'ver',
    agenda: 'gestionar',
    recordatorios: 'ver',
  },
  [Rol.VENDEDOR]: {
    pacientes: 'gestionar',
    clinica: 'ver',
    inventario: 'ver',
    ventas: 'gestionar',
    caja: 'gestionar',
    ordenes: 'gestionar',
    agenda: 'gestionar',
    recordatorios: 'gestionar',
  },
};

export function tienePermiso(rol: Rol, modulo: Modulo, accion: Accion) {
  const concedido = PERMISOS[rol][modulo];
  return concedido === 'gestionar' || concedido === accion;
}

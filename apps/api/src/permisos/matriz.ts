import { Rol } from '../generated/prisma/enums.js';

export const MODULOS = [
  'usuarios',
  'sedes',
  'auditoria',
  'pacientes', // datos personales y de contacto
  'clinica', // consultas, historial y recetas
  'inventario',
  'ventas',
  'caja',
  'ordenes',
  'compras',
  'reportes',
] as const;

export type Modulo = (typeof MODULOS)[number];
/** `gestionar` incluye `ver`. */
export type Accion = 'ver' | 'gestionar';
export type Permisos = Partial<Record<Modulo, Accion>>;

/**
 * Qué puede hacer cada rol. Lo que no aparece está prohibido.
 * RNF-02: solo optometrista y administrador tienen `clinica`.
 */
export const PERMISOS: Record<Rol, Permisos> = {
  [Rol.ADMINISTRADOR]: Object.fromEntries(
    MODULOS.map((modulo) => [modulo, 'gestionar']),
  ),
  [Rol.OPTOMETRISTA]: {
    pacientes: 'gestionar',
    clinica: 'gestionar',
    inventario: 'ver',
    ordenes: 'ver',
  },
  [Rol.VENDEDOR]: {
    pacientes: 'gestionar',
    inventario: 'ver',
    ventas: 'gestionar',
    caja: 'gestionar',
    ordenes: 'gestionar',
  },
  [Rol.TECNICO]: {
    inventario: 'ver',
    ordenes: 'gestionar',
  },
};

export function tienePermiso(rol: Rol, modulo: Modulo, accion: Accion) {
  const concedido = PERMISOS[rol][modulo];
  return concedido === 'gestionar' || concedido === accion;
}

import type { NombreIcono } from "./modulos";
import type { Accion, Modulo } from "./tipos";

export type Atajo = {
  tecla: string;
  nombre: string;
  ruta: string;
  icono: NombreIcono;
  /** Dónde queda el cursor al llegar, para seguir sin tocar el ratón. */
  foco?: string;
};

const BUSCADOR = 'main input[type="search"]';

/**
 * Cada tecla hace siempre lo mismo; quien no tiene el permiso no la ve. Se evitan
 * F5, F11 y F12: el navegador las usa para recargar, pantalla completa y desarrollo.
 */
const ATAJOS: (Atajo & { modulo: Modulo; accion: Accion })[] = [
  {
    tecla: "F2",
    nombre: "Nueva venta",
    ruta: "/ventas/nueva",
    icono: "ventas",
    foco: BUSCADOR,
    modulo: "ventas",
    accion: "gestionar",
  },
  {
    tecla: "F3",
    nombre: "Buscar paciente",
    ruta: "/pacientes",
    icono: "pacientes",
    foco: BUSCADOR,
    modulo: "pacientes",
    accion: "ver",
  },
  {
    tecla: "F4",
    nombre: "¿Hay lunas?",
    ruta: "/inventario/disponibilidad",
    icono: "lunas",
    foco: 'main input[name="odEsfera"]',
    modulo: "inventario",
    accion: "ver",
  },
  {
    tecla: "F6",
    nombre: "Nuevo paciente",
    ruta: "/pacientes/nuevo",
    icono: "pacientes",
    foco: 'main input[name="numeroDocumento"]',
    modulo: "pacientes",
    accion: "gestionar",
  },
  {
    tecla: "F7",
    nombre: "Agenda de hoy",
    ruta: "/agenda",
    icono: "agenda",
    modulo: "agenda",
    accion: "ver",
  },
  {
    tecla: "F8",
    nombre: "Caja",
    ruta: "/caja",
    icono: "caja",
    modulo: "caja",
    accion: "ver",
  },
  {
    tecla: "F9",
    nombre: "Órdenes de trabajo",
    ruta: "/ordenes",
    icono: "ordenes",
    foco: BUSCADOR,
    modulo: "ordenes",
    accion: "ver",
  },
  {
    tecla: "F10",
    nombre: "Ingreso de lunas",
    ruta: "/inventario/ingreso",
    icono: "inventario",
    modulo: "lunas",
    accion: "gestionar",
  },
];

export const atajosDe = (puede: (modulo: Modulo, accion: Accion) => boolean): Atajo[] =>
  ATAJOS.filter(({ modulo, accion }) => puede(modulo, accion)).map(
    ({ tecla, nombre, ruta, icono, foco }) => ({ tecla, nombre, ruta, icono, foco }),
  );

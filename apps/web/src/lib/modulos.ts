import type { Modulo } from "./tipos";

export type NombreIcono =
  | "agenda"
  | "auditoria"
  | "caja"
  | "compras"
  | "facturacion"
  | "inicio"
  | "inventario"
  | "lunas"
  | "ordenes"
  | "pacientes"
  | "recetas"
  | "recordatorios"
  | "reportes"
  | "sedes"
  | "usuarios"
  | "ventas"
  | "web";

type Entrada = { modulo: Modulo; nombre: string; ruta: string; icono: NombreIcono };

/**
 * El menú, por áreas. Cada entrada aparece en los roles que tienen el permiso, y
 * un área sin entradas no se muestra.
 */
export const AREAS: { nombre: string; modulos: Entrada[] }[] = [
  {
    nombre: "Atención",
    modulos: [
      { modulo: "agenda", nombre: "Agenda de citas", ruta: "/agenda", icono: "agenda" },
      { modulo: "pacientes", nombre: "Pacientes e historial", ruta: "/pacientes", icono: "pacientes" },
      { modulo: "clinica", nombre: "Recetas", ruta: "/recetas", icono: "recetas" },
      { modulo: "recordatorios", nombre: "Recordatorios", ruta: "/recordatorios", icono: "recordatorios" },
    ],
  },
  {
    nombre: "Ventas",
    modulos: [
      { modulo: "ventas", nombre: "Ventas", ruta: "/ventas", icono: "ventas" },
      { modulo: "caja", nombre: "Caja", ruta: "/caja", icono: "caja" },
      { modulo: "ordenes", nombre: "Órdenes de trabajo", ruta: "/ordenes", icono: "ordenes" },
      { modulo: "ventas", nombre: "Facturación", ruta: "/facturacion", icono: "facturacion" },
    ],
  },
  {
    nombre: "Almacén",
    modulos: [
      { modulo: "inventario", nombre: "Inventario", ruta: "/inventario", icono: "inventario" },
      { modulo: "compras", nombre: "Compras", ruta: "/compras", icono: "compras" },
    ],
  },
  {
    nombre: "Administración",
    modulos: [
      { modulo: "reportes", nombre: "Reportes", ruta: "/reportes", icono: "reportes" },
      { modulo: "web", nombre: "Página web", ruta: "/pagina-web", icono: "web" },
      { modulo: "usuarios", nombre: "Usuarios", ruta: "/usuarios", icono: "usuarios" },
      { modulo: "sedes", nombre: "Sedes", ruta: "/sedes", icono: "sedes" },
      { modulo: "auditoria", nombre: "Auditoría", ruta: "/auditoria", icono: "auditoria" },
    ],
  },
];

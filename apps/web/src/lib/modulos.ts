import type { Modulo } from "./tipos";

/**
 * Módulos del sistema, en el orden del menú. Al construir uno se le pone su
 * `ruta`, y aparece en el menú de los roles que tienen el permiso.
 */
export const MODULOS: { modulo: Modulo; nombre: string; ruta?: string }[] = [
  { modulo: "pacientes", nombre: "Pacientes e historial", ruta: "/pacientes" },
  { modulo: "clinica", nombre: "Recetas", ruta: "/recetas" },
  { modulo: "inventario", nombre: "Inventario", ruta: "/inventario" },
  { modulo: "ventas", nombre: "Ventas", ruta: "/ventas" },
  { modulo: "ventas", nombre: "Facturación", ruta: "/facturacion" },
  { modulo: "caja", nombre: "Caja", ruta: "/caja" },
  { modulo: "ordenes", nombre: "Órdenes de trabajo", ruta: "/ordenes" },
  { modulo: "compras", nombre: "Compras", ruta: "/compras" },
  { modulo: "reportes", nombre: "Reportes", ruta: "/reportes" },
  { modulo: "agenda", nombre: "Agenda de citas", ruta: "/agenda" },
  { modulo: "recordatorios", nombre: "Recordatorios", ruta: "/recordatorios" },
  { modulo: "web", nombre: "Página web", ruta: "/pagina-web" },
  { modulo: "usuarios", nombre: "Usuarios", ruta: "/usuarios" },
  { modulo: "sedes", nombre: "Sedes", ruta: "/sedes" },
  { modulo: "auditoria", nombre: "Auditoría", ruta: "/auditoria" },
];

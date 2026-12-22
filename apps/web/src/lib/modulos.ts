import type { Modulo } from "./tipos";

/**
 * Módulos del sistema, en el orden del menú. Al construir uno se le pone su
 * `ruta`, y aparece en el menú de los roles que tienen el permiso.
 */
export const MODULOS: { modulo: Modulo; nombre: string; ruta?: string }[] = [
  { modulo: "pacientes", nombre: "Pacientes e historial", ruta: "/pacientes" },
  { modulo: "clinica", nombre: "Recetas", ruta: "/recetas" },
  { modulo: "inventario", nombre: "Inventario", ruta: "/inventario" },
  { modulo: "ventas", nombre: "Ventas" },
  { modulo: "caja", nombre: "Caja" },
  { modulo: "ordenes", nombre: "Órdenes de trabajo" },
  { modulo: "compras", nombre: "Compras" },
  { modulo: "reportes", nombre: "Reportes" },
  { modulo: "agenda", nombre: "Agenda de citas", ruta: "/agenda" },
  { modulo: "recordatorios", nombre: "Recordatorios", ruta: "/recordatorios" },
  { modulo: "web", nombre: "Página web", ruta: "/pagina-web" },
  { modulo: "usuarios", nombre: "Usuarios", ruta: "/usuarios" },
  { modulo: "sedes", nombre: "Sedes", ruta: "/sedes" },
  { modulo: "auditoria", nombre: "Auditoría", ruta: "/auditoria" },
];

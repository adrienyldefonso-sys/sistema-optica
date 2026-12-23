/** Formas que devuelve la API (apps/api). */
export const ROLES = {
  ADMINISTRADOR: "Administrador",
  OPTOMETRISTA: "Optometrista",
  VENDEDOR: "Vendedor",
} as const;
export type Rol = keyof typeof ROLES;

export type Modulo =
  | "usuarios"
  | "sedes"
  | "auditoria"
  | "pacientes"
  | "clinica"
  | "inventario"
  | "lunas"
  | "ventas"
  | "caja"
  | "ordenes"
  | "compras"
  | "reportes"
  | "agenda"
  | "recordatorios"
  | "web";
export type Accion = "ver" | "gestionar";

export type UsuarioSesion = {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  sedeId: string;
  sede: { nombre: string };
  debeCambiarPassword: boolean;
  permisos: Partial<Record<Modulo, Accion>>;
};

export type Usuario = Omit<UsuarioSesion, "permisos"> & {
  activo: boolean;
  creadoEn: string;
  ultimoAcceso: string | null;
  bloqueadoHasta: string | null;
};

export type Sede = {
  id: string;
  nombre: string;
  direccion: string | null;
  activa: boolean;
};

export const ACCIONES_AUDITORIA = {
  CREAR: "Creó",
  ACTUALIZAR: "Modificó",
  ELIMINAR: "Eliminó",
  INICIO_SESION: "Inició sesión",
  INICIO_FALLIDO: "Falló al iniciar sesión",
  BLOQUEO: "Cuenta bloqueada",
  DESBLOQUEO: "Desbloqueó la cuenta",
  CIERRE_SESION: "Cerró sesión",
} as const;

export type RegistroAuditoria = {
  id: string;
  fecha: string;
  usuario: { nombre: string } | null;
  accion: keyof typeof ACCIONES_AUDITORIA;
  entidad: string;
  entidadId: string | null;
  antes: Record<string, unknown> | null;
  despues: Record<string, unknown> | null;
};

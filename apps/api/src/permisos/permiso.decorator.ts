import { Can, Policy } from '@nestjs/authorization';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { type Accion, type Modulo, tienePermiso } from './matriz.js';

@Policy()
export class PermisosPolicy {
  /** Con una contraseña puesta por un administrador no se opera: primero hay que cambiarla. */
  acceder(
    usuario: UsuarioSesion | null,
    modulo: Modulo,
    accion: Accion,
  ): boolean {
    return (
      usuario !== null &&
      !usuario.debeCambiarPassword &&
      tienePermiso(usuario.rol, modulo, accion)
    );
  }
}

/**
 * Exige un permiso en una ruta o controlador: `@Permiso('ventas', 'gestionar')`.
 * Una ruta sin `@Permiso()`, `@Can.Anyone()` ni `@Public()` responde 403.
 */
export const Permiso = (modulo: Modulo, accion: Accion) =>
  Can(PermisosPolicy, 'acceder', () => [modulo, accion]);

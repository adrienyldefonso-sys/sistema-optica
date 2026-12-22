import { Rol } from '../generated/prisma/enums.js';
import { MODULOS, tienePermiso } from './matriz.js';

describe('matriz de permisos', () => {
  it('solo optometrista y administrador ven datos clínicos (RNF-02)', () => {
    const conAcceso = Object.values(Rol).filter((rol) =>
      tienePermiso(rol, 'clinica', 'ver'),
    );
    expect(conAcceso.sort()).toEqual(['ADMINISTRADOR', 'OPTOMETRISTA']);
  });

  it('solo el administrador accede a usuarios, sedes y auditoría', () => {
    for (const modulo of ['usuarios', 'sedes', 'auditoria'] as const) {
      const conAcceso = Object.values(Rol).filter((rol) =>
        tienePermiso(rol, modulo, 'ver'),
      );
      expect(conAcceso).toEqual(['ADMINISTRADOR']);
    }
  });

  it('gestionar incluye ver, pero ver no incluye gestionar', () => {
    expect(tienePermiso('OPTOMETRISTA', 'pacientes', 'ver')).toBe(true);
    expect(tienePermiso('OPTOMETRISTA', 'inventario', 'ver')).toBe(true);
    expect(tienePermiso('OPTOMETRISTA', 'inventario', 'gestionar')).toBe(false);
  });

  it('el administrador gestiona todos los módulos', () => {
    for (const modulo of MODULOS) {
      expect(tienePermiso('ADMINISTRADOR', modulo, 'gestionar')).toBe(true);
    }
  });
});

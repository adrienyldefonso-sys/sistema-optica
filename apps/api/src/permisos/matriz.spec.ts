import { Rol } from '../generated/prisma/enums.js';
import { MODULOS, tienePermiso } from './matriz.js';

describe('matriz de permisos', () => {
  it('todos consultan datos clínicos, pero solo el optometrista los registra (RNF-02)', () => {
    const roles = Object.values(Rol);
    expect(roles.every((rol) => tienePermiso(rol, 'clinica', 'ver'))).toBe(
      true,
    );
    expect(
      roles.filter((rol) => tienePermiso(rol, 'clinica', 'gestionar')),
    ).toEqual(['OPTOMETRISTA']);
  });

  it('solo el administrador accede a usuarios, sedes y auditoría', () => {
    for (const modulo of ['usuarios', 'sedes', 'auditoria'] as const) {
      const conAcceso = Object.values(Rol).filter((rol) =>
        tienePermiso(rol, modulo, 'ver'),
      );
      expect(conAcceso).toEqual(['ADMINISTRADOR']);
    }
  });

  it('el administrador y el optometrista gestionan el stock de lunas; el vendedor solo lo ve', () => {
    const roles = Object.values(Rol);
    expect(
      roles.filter((rol) => tienePermiso(rol, 'lunas', 'gestionar')),
    ).toEqual(['ADMINISTRADOR', 'OPTOMETRISTA']);
    expect(tienePermiso('VENDEDOR', 'lunas', 'ver')).toBe(false);
    expect(tienePermiso('VENDEDOR', 'inventario', 'ver')).toBe(true);
  });

  it('gestionar incluye ver, pero ver no incluye gestionar', () => {
    expect(tienePermiso('OPTOMETRISTA', 'pacientes', 'ver')).toBe(true);
    expect(tienePermiso('OPTOMETRISTA', 'inventario', 'ver')).toBe(true);
    expect(tienePermiso('OPTOMETRISTA', 'inventario', 'gestionar')).toBe(false);
  });

  it('el administrador gestiona todos los módulos menos el clínico', () => {
    for (const modulo of MODULOS.filter((m) => m !== 'clinica')) {
      expect(tienePermiso('ADMINISTRADOR', modulo, 'gestionar')).toBe(true);
    }
  });
});

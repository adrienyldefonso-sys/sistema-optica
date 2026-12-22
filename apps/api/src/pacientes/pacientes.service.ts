import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { deFecha } from '../comun/fechas.js';
import { paginas } from '../comun/paginas.js';
import { normalizar, palabras } from '../comun/texto.js';
import type { Prisma } from '../generated/prisma/client.js';
import { tienePermiso } from '../permisos/matriz.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';
import {
  type AntecedentesDto,
  type BuscarDto,
  esMenor,
  type PacienteDto,
} from './pacientes.dto.js';

const POR_PAGINA = 20;

const identidad = {
  id: true,
  tipoDocumento: true,
  numeroDocumento: true,
  nombres: true,
  apellidos: true,
  telefono: true,
} satisfies Prisma.PacienteSelect;

const ficha = {
  ...identidad,
  fechaNacimiento: true,
  email: true,
  direccion: true,
  ocupacion: true,
  antecedentes: true,
  consentimientoEn: true,
  parentesco: true,
  creadoEn: true,
  apoderado: { select: identidad },
  menores: { select: { ...identidad, parentesco: true } },
} satisfies Prisma.PacienteSelect;

/** Condición de búsqueda por nombre, documento o teléfono, sin importar tildes ni orden. */
export const coincide = (buscar: string): Prisma.PacienteWhereInput => ({
  AND: palabras(buscar).map((palabra) => ({ busqueda: { contains: palabra } })),
});

@Injectable()
export class PacientesService {
  constructor(private readonly prisma: PrismaService) {}

  async buscar({ buscar, pagina }: BuscarDto) {
    const where = coincide(buscar);
    const [total, pacientes] = await Promise.all([
      this.prisma.paciente.count({ where }),
      this.prisma.paciente.findMany({
        where,
        select: { ...identidad, fechaNacimiento: true },
        orderBy: [{ apellidos: 'asc' }, { nombres: 'asc' }, { id: 'asc' }],
        skip: (pagina - 1) * POR_PAGINA,
        take: POR_PAGINA,
      }),
    ]);
    return { total, pagina, paginas: paginas(total, POR_PAGINA), pacientes };
  }

  obtener(id: string) {
    return this.prisma.paciente.findUniqueOrThrow({
      where: { id },
      select: ficha,
    });
  }

  crear({ apoderado, consentimiento, ...datos }: PacienteDto) {
    return this.prisma.transaccion(async (tx) => {
      await this.exigirDocumentoLibre(tx, datos);
      return tx.paciente.create({
        data: {
          ...datos,
          consentimientoEn: consentimiento ? new Date() : null,
          ...(await this.enlazarApoderado(tx, apoderado)),
        },
        select: ficha,
      });
    });
  }

  editar(id: string, { apoderado, consentimiento, ...datos }: PacienteDto) {
    return this.prisma.transaccion(async (tx) => {
      const actual = await tx.paciente.findUniqueOrThrow({
        where: { id },
        select: {
          consentimientoEn: true,
          _count: { select: { menores: true } },
        },
      });
      if (apoderado && actual._count.menores > 0) {
        throw new BadRequestException(
          'Esta persona es apoderada de un menor: su fecha de nacimiento no puede ser la de un menor de edad.',
        );
      }
      await this.exigirDocumentoLibre(tx, datos, id);
      return tx.paciente.update({
        where: { id },
        data: {
          ...datos,
          // Conserva la fecha en que aceptó por primera vez.
          consentimientoEn: consentimiento
            ? (actual.consentimientoEn ?? new Date())
            : null,
          ...(await this.enlazarApoderado(tx, apoderado)),
        },
        select: ficha,
      });
    });
  }

  guardarAntecedentes(id: string, antecedentes: AntecedentesDto) {
    return this.prisma.transaccion((tx) =>
      tx.paciente.update({
        where: { id },
        data: { antecedentes },
        select: ficha,
      }),
    );
  }

  /** Lo que forma la línea de tiempo (RF-05), cada lista de lo más nuevo a lo más antiguo. */
  async historial(id: string, { rol }: UsuarioSesion) {
    const [consultas, recetas, ventas] = await Promise.all([
      this.prisma.consulta.findMany({
        where: { pacienteId: id },
        select: {
          id: true,
          fecha: true,
          motivo: true,
          diagnostico: true,
          optometrista: { select: { nombre: true } },
        },
        orderBy: { fecha: 'desc' },
      }),
      this.prisma.receta.findMany({
        where: { pacienteId: id },
        include: { optometrista: { select: { nombre: true } } },
        orderBy: [{ fecha: 'desc' }, { creadaEn: 'desc' }],
      }),
      this.prisma.venta.findMany({
        where: { pacienteId: id, estado: { not: 'COTIZACION' } },
        select: {
          id: true,
          fecha: true,
          total: true,
          saldo: true,
          estado: true,
          ordenes: {
            select: {
              id: true,
              codigo: true,
              estado: true,
              fechaPrometida: true,
              fechaEntrega: true,
            },
          },
        },
        orderBy: { fecha: 'desc' },
      }),
    ]);
    return {
      consultas,
      recetas,
      // Los importes son solo para quien trabaja con ventas.
      compras: tienePermiso(rol, 'ventas', 'ver')
        ? ventas.map(({ id, fecha, total, saldo, estado }) => ({
            id,
            fecha,
            total,
            saldo,
            estado,
          }))
        : [],
      trabajos: tienePermiso(rol, 'ordenes', 'ver')
        ? ventas.flatMap(({ fecha, ordenes }) =>
            ordenes.map((orden) => ({ ...orden, fecha })),
          )
        : [],
    };
  }

  private async exigirDocumentoLibre(
    tx: Tx,
    { tipoDocumento, numeroDocumento }: DocumentoDe,
    id?: string,
  ) {
    const otro = await tx.paciente.findUnique({
      where: {
        tipoDocumento_numeroDocumento: { tipoDocumento, numeroDocumento },
      },
      select: identidad,
    });
    if (otro && otro.id !== id) {
      throw new ConflictException(
        `Ese documento ya está registrado a nombre de ${otro.nombres} ${otro.apellidos}.`,
      );
    }
  }

  /** Enlaza al apoderado por su documento, o lo registra si es la primera vez que viene. */
  private async enlazarApoderado(tx: Tx, apoderado: PacienteDto['apoderado']) {
    if (!apoderado) return { apoderadoId: null, parentesco: null };
    const { parentesco, ...datos } = apoderado;
    const { tipoDocumento, numeroDocumento } = datos;
    const existente = await tx.paciente.findUnique({
      where: {
        tipoDocumento_numeroDocumento: { tipoDocumento, numeroDocumento },
      },
      select: { ...identidad, fechaNacimiento: true },
    });
    if (!existente) {
      const { id } = await tx.paciente.create({ data: datos });
      return { apoderadoId: id, parentesco };
    }
    // Un dígito errado enlazaría al menor con otra persona.
    if (nombreDe(existente) !== nombreDe(datos)) {
      throw new ConflictException(
        `El documento del apoderado ya está registrado a nombre de ${existente.nombres} ${existente.apellidos}. Corrige el número o escribe el nombre igual.`,
      );
    }
    if (
      existente.fechaNacimiento &&
      esMenor(deFecha(existente.fechaNacimiento))
    ) {
      throw new BadRequestException('El apoderado debe ser mayor de edad.');
    }
    if (datos.telefono && datos.telefono !== existente.telefono) {
      await tx.paciente.update({
        where: { id: existente.id },
        data: { telefono: datos.telefono },
      });
    }
    return { apoderadoId: existente.id, parentesco };
  }
}

type DocumentoDe = Pick<PacienteDto, 'tipoDocumento' | 'numeroDocumento'>;

const nombreDe = (p: { nombres: string; apellidos: string }) =>
  normalizar(`${p.nombres} ${p.apellidos}`);

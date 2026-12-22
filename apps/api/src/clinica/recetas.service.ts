import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { aFecha, deFecha, hoyEnLima, unAnioDespues } from '../comun/fechas.js';
import { paginas } from '../comun/paginas.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { BuscarDto } from '../pacientes/pacientes.dto.js';
import { coincide } from '../pacientes/pacientes.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { crearRecetaPdf } from './receta-pdf.js';
import type { RecetaDto } from './recetas.dto.js';

const POR_PAGINA = 20;

const include = {
  optometrista: { select: { nombre: true, sede: true } },
  paciente: {
    select: {
      id: true,
      nombres: true,
      apellidos: true,
      tipoDocumento: true,
      numeroDocumento: true,
      fechaNacimiento: true,
    },
  },
  _count: { select: { ordenes: true } },
} satisfies Prisma.RecetaInclude;

export type RecetaCompleta = Prisma.RecetaGetPayload<{
  include: typeof include;
}>;

@Injectable()
export class RecetasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contexto: AuthenticationContext<UsuarioSesion>,
  ) {}

  /** Las más recientes primero; `buscar` filtra por paciente. */
  async listar({ buscar, pagina }: BuscarDto) {
    const where = buscar.trim() ? { paciente: coincide(buscar) } : {};
    const [total, recetas] = await Promise.all([
      this.prisma.receta.count({ where }),
      this.prisma.receta.findMany({
        where,
        include,
        orderBy: [{ fecha: 'desc' }, { creadaEn: 'desc' }],
        skip: (pagina - 1) * POR_PAGINA,
        take: POR_PAGINA,
      }),
    ]);
    return { total, pagina, paginas: paginas(total, POR_PAGINA), recetas };
  }

  obtener(id: string) {
    return this.prisma.receta.findUniqueOrThrow({ where: { id }, include });
  }

  async pdf(id: string) {
    const receta = await this.obtener(id);
    return { receta, contenido: await crearRecetaPdf(receta) };
  }

  crear(pacienteId: string, datos: RecetaDto, consultaId?: string) {
    const optometristaId = this.contexto.requireUser().id;
    return this.prisma.transaccion(async (tx) => {
      if (consultaId) {
        const consulta = await tx.consulta.findUniqueOrThrow({
          where: { id: consultaId },
          select: { pacienteId: true, receta: { select: { id: true } } },
        });
        if (consulta.pacienteId !== pacienteId) {
          throw new BadRequestException('La consulta es de otro paciente.');
        }
        if (consulta.receta) {
          throw new ConflictException('Esa consulta ya tiene una receta.');
        }
      }
      return tx.receta.create({
        data: {
          ...datos.medidas,
          ...vigencia(datos.fecha ?? hoyEnLima(), datos.vence),
          pacienteId,
          consultaId,
          optometristaId,
        },
        include,
      });
    });
  }

  editar(id: string, datos: RecetaDto) {
    return this.prisma.transaccion(async (tx) => {
      const actual = await tx.receta.findUniqueOrThrow({
        where: { id },
        select: { fecha: true, _count: { select: { ordenes: true } } },
      });
      // El taller ya trabaja con esas medidas: una corrección es otra receta.
      if (actual._count.ordenes > 0) {
        throw new ConflictException(
          'Esta receta ya tiene una orden de trabajo y no se puede modificar. Registra una receta nueva.',
        );
      }
      return tx.receta.update({
        where: { id },
        data: {
          ...datos.medidas,
          ...vigencia(datos.fecha ?? deFecha(actual.fecha), datos.vence),
        },
        include,
      });
    });
  }
}

/** Fechas de la receta; si no se indica el vencimiento, se sugiere un año. */
function vigencia(fecha: string, vence: string | null) {
  if (vence && vence <= fecha) {
    throw new BadRequestException(
      'El vencimiento debe ser posterior a la fecha de la receta.',
    );
  }
  return { fecha: aFecha(fecha), vence: aFecha(vence ?? unAnioDespues(fecha)) };
}

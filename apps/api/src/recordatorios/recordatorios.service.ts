import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { leerConfig } from '../comun/config.js';
import { aFecha, hoyEnLima } from '../comun/fechas.js';
import { paginas } from '../comun/paginas.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Mensajeria } from './mensajeria.js';
import type { FiltrosDto } from './recordatorios.dto.js';
import { textoCita, textoControl, textoTrabajoListo } from './textos.js';

const POR_PAGINA = 30;
const HORA = 60 * 60 * 1000;
/** Una receta más vieja que esto ya no genera aviso: evita escribir a todo el historial. */
const DIAS_DE_GRACIA = 60;
const POR_TANDA = 200;

type Nuevo = Prisma.RecordatorioCreateManyInput;

const contacto = {
  id: true,
  nombres: true,
  telefono: true,
  email: true,
} satisfies Prisma.PacienteSelect;
const conApoderado = {
  ...contacto,
  apoderado: { select: contacto },
} satisfies Prisma.PacienteSelect;
type ConApoderado = Prisma.PacienteGetPayload<{ select: typeof conApoderado }>;

@Injectable()
export class RecordatoriosService {
  private readonly log = new Logger(RecordatoriosService.name);
  private readonly web = leerConfig().WEB_ORIGIN;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mensajeria: Mensajeria,
  ) {}

  async listar({ tipo, estado, pagina }: FiltrosDto) {
    const where = { tipo, estado };
    const [total, recordatorios] = await Promise.all([
      this.prisma.recordatorio.count({ where }),
      this.prisma.recordatorio.findMany({
        where,
        orderBy: [{ creadoEn: 'desc' }, { id: 'asc' }],
        skip: (pagina - 1) * POR_PAGINA,
        take: POR_PAGINA,
      }),
    ]);
    return {
      modo: leerConfig().RECORDATORIOS_MODO,
      total,
      pagina,
      paginas: paginas(total, POR_PAGINA),
      recordatorios,
    };
  }

  /** En horario de día: nadie quiere un aviso de su óptica de madrugada. */
  @Cron('0 */15 9-19 * * *', {
    timeZone: 'America/Lima',
    waitForCompletion: true,
  })
  async tarea() {
    try {
      await this.procesar();
    } catch (error) {
      this.log.error('No se pudieron procesar los recordatorios', error);
    }
  }

  /** Busca a quién avisar, arma los mensajes que falten y los entrega. */
  async procesar() {
    const nuevos = (
      await Promise.all([this.citas(), this.trabajos(), this.controles()])
    ).flat();
    const { count } = await this.prisma.transaccionSistema((tx) =>
      // `clave` es única: lo ya avisado se omite.
      tx.recordatorio.createMany({ data: nuevos, skipDuplicates: true }),
    );
    await this.enviarPendientes();
    return { nuevos: count };
  }

  private async enviarPendientes() {
    const pendientes = await this.prisma.recordatorio.findMany({
      where: { estado: 'PENDIENTE' },
      orderBy: { creadoEn: 'asc' },
      take: POR_TANDA,
    });
    for (const { id, canal, destino, mensaje } of pendientes) {
      const data = await this.mensajeria
        .enviar({ canal, destino, mensaje })
        .then(
          (estado) => ({ estado, enviadoEn: new Date() }),
          (error: unknown) => ({
            estado: 'FALLIDO' as const,
            error: String(error).slice(0, 500),
          }),
        );
      await this.prisma.transaccionSistema((tx) =>
        tx.recordatorio.updateMany({
          where: { id, estado: 'PENDIENTE' },
          data,
        }),
      );
    }
  }

  /** Citas confirmadas de las próximas 24 horas. */
  private async citas(): Promise<Nuevo[]> {
    const ahora = Date.now();
    const citas = await this.prisma.cita.findMany({
      where: {
        estado: 'CONFIRMADA',
        inicio: {
          gt: new Date(ahora + HORA),
          lte: new Date(ahora + 24 * HORA),
        },
      },
      include: { sede: { select: { direccion: true } } },
    });
    return citas.map((c) => ({
      // Si la cita cambia de hora, se vuelve a avisar.
      clave: `cita:${c.id}:${c.inicio.toISOString()}`,
      tipo: 'CITA',
      canal: 'WHATSAPP',
      destino: c.telefono,
      nombre: c.nombre,
      pacienteId: c.pacienteId,
      mensaje: textoCita(c.nombre, c.inicio, c.sede.direccion),
    }));
  }

  private async trabajos(): Promise<Nuevo[]> {
    const ordenes = await this.prisma.ordenTrabajo.findMany({
      where: { estado: 'LISTA', venta: { paciente: { isNot: null } } },
      select: {
        id: true,
        codigo: true,
        venta: { select: { paciente: { select: conApoderado } } },
      },
    });
    return ordenes.flatMap(({ id, codigo, venta }) => {
      const a = aQuien(venta.paciente!);
      return a
        ? [
            {
              ...a.envio,
              clave: `orden:${id}`,
              tipo: 'TRABAJO_LISTO' as const,
              mensaje: textoTrabajoListo(a.envio.nombre, codigo, this.web),
            },
          ]
        : [];
    });
  }

  /**
   * Un año después de la última receta, si no hay otra cita por venir. Es una
   * invitación, así que solo va a quien autorizó el uso de sus datos.
   */
  private async controles(): Promise<Nuevo[]> {
    const hoy = hoyEnLima();
    const hasta = aFecha(
      `${Number(hoy.slice(0, 4)) - 1}${hoy.slice(4) === '-02-29' ? '-02-28' : hoy.slice(4)}`,
    );
    const desde = new Date(hasta.getTime() - DIAS_DE_GRACIA * 24 * HORA);
    const recetas = await this.prisma.receta.findMany({
      where: {
        fecha: { gte: desde, lte: hasta },
        paciente: {
          consentimientoEn: { not: null },
          recetas: { none: { fecha: { gt: hasta } } },
          citas: {
            none: {
              inicio: { gte: new Date() },
              estado: { in: ['SOLICITADA', 'CONFIRMADA'] },
            },
          },
        },
      },
      select: { id: true, fecha: true, paciente: { select: conApoderado } },
      orderBy: [{ fecha: 'desc' }, { creadaEn: 'desc' }],
    });
    const vistos = new Set<string>();
    return recetas.flatMap(({ id, paciente }) => {
      if (vistos.has(paciente.id)) return [];
      vistos.add(paciente.id);
      const a = aQuien(paciente);
      return a
        ? [
            {
              ...a.envio,
              clave: `control:${id}`,
              tipo: 'CONTROL_ANUAL' as const,
              mensaje: textoControl(
                a.envio.nombre,
                a.esApoderado ? paciente.nombres : null,
                this.web,
              ),
            },
          ]
        : [];
    });
  }
}

/** A un menor se le escribe a través de su apoderado. Sin teléfono ni correo, no hay aviso. */
function aQuien(paciente: ConApoderado) {
  const persona = paciente.apoderado ?? paciente;
  const destino = persona.telefono ?? persona.email;
  if (!destino) return null;
  return {
    esApoderado: paciente.apoderado !== null,
    envio: {
      canal: persona.telefono ? ('WHATSAPP' as const) : ('CORREO' as const),
      destino,
      nombre: persona.nombres,
      pacienteId: paciente.id,
    },
  };
}

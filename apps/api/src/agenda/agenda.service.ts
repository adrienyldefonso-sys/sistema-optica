import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import {
  aFecha,
  diaEnLima,
  hoyEnLima,
  instanteEnLima,
  sumarDias,
} from '../comun/fechas.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';
import type {
  BloqueoDto,
  CitaDto,
  EstadoCitaDto,
  HorarioDto,
  ReservaDto,
} from './agenda.dto.js';
import { diasDesde, horasLibres } from './disponibilidad.js';

/** Con cuánta anticipación se reserva desde la web. */
const HORAS_DE_ANTICIPACION = 2;
const DIAS_DE_RESERVA = 30;
/** Citas futuras que puede tener un mismo teléfono desde la web. */
const RESERVAS_POR_TELEFONO = 2;

const ACTIVAS = {
  estado: { notIn: ['CANCELADA', 'NO_ASISTIO'] },
} satisfies Prisma.CitaWhereInput;

const conDetalle = {
  optometrista: { select: { id: true, nombre: true } },
  paciente: {
    select: { id: true, nombres: true, apellidos: true, telefono: true },
  },
} satisfies Prisma.CitaInclude;

@Injectable()
export class AgendaService {
  constructor(private readonly prisma: PrismaService) {}

  /** Lo de un día, por optometrista, y las solicitudes de la web de cualquier día. */
  async delDia(dia: string, { sedeId }: UsuarioSesion) {
    const [optometristas, porConfirmar, duracion] = await Promise.all([
      this.conAgenda(this.prisma, dia, 1, { sedeId }),
      this.prisma.cita.findMany({
        where: { sedeId, estado: 'SOLICITADA', inicio: { gte: new Date() } },
        include: conDetalle,
        orderBy: { inicio: 'asc' },
      }),
      this.duracion(this.prisma),
    ]);
    const citas = await this.prisma.cita.findMany({
      where: { sedeId, inicio: this.rango(dia, 1) },
      include: conDetalle,
      orderBy: { inicio: 'asc' },
    });
    // Quien ya no atiende sigue apareciendo si ese día tenía citas.
    const inactivos = new Map(
      citas
        .filter((c) => !optometristas.some((o) => o.id === c.optometristaId))
        .map((c) => [c.optometristaId, c.optometrista]),
    );
    const columnas = [
      ...optometristas.map((o) => ({
        id: o.id,
        nombre: o.nombre,
        tieneHorario: o.horarios.length > 0,
        bloqueo: o.bloqueos.length > 0,
        libres: horasLibres(dia, o, duracion, new Date()),
      })),
      ...[...inactivos.values()].map((o) => ({
        ...o,
        tieneHorario: false,
        bloqueo: false,
        libres: [],
      })),
    ];
    return {
      dia,
      duracion,
      porConfirmar,
      optometristas: columnas.map((o) => ({
        ...o,
        citas: citas.filter((c) => c.optometristaId === o.id),
      })),
    };
  }

  obtener(id: string) {
    return this.prisma.cita.findUniqueOrThrow({
      where: { id },
      include: conDetalle,
    });
  }

  dePaciente(pacienteId: string) {
    return this.prisma.cita.findMany({
      where: { pacienteId },
      include: conDetalle,
      orderBy: { inicio: 'desc' },
      take: 20,
    });
  }

  crear({ duracion, ...datos }: CitaDto) {
    const fin = new Date(datos.inicio.getTime() + duracion * 60_000);
    return this.prisma.transaccion(async (tx) => {
      const optometrista = await this.reservarTurno(tx, { ...datos, fin });
      return tx.cita.create({
        data: { ...datos, fin, sedeId: optometrista.sedeId },
        include: conDetalle,
      });
    });
  }

  editar(id: string, { duracion, ...datos }: CitaDto) {
    const fin = new Date(datos.inicio.getTime() + duracion * 60_000);
    return this.prisma.transaccion(async (tx) => {
      const actual = await tx.cita.findUniqueOrThrow({ where: { id } });
      const mismoTurno =
        actual.optometristaId === datos.optometristaId &&
        actual.inicio.getTime() === datos.inicio.getTime() &&
        actual.fin.getTime() === fin.getTime();
      let { sedeId } = actual;
      if (!mismoTurno) {
        if (!['SOLICITADA', 'CONFIRMADA'].includes(actual.estado)) {
          throw new BadRequestException(
            'Solo se cambia la hora de una cita pendiente.',
          );
        }
        ({ sedeId } = await this.reservarTurno(tx, { ...datos, fin }, id));
      }
      return tx.cita.update({
        where: { id },
        data: { ...datos, fin, sedeId },
        include: conDetalle,
      });
    });
  }

  cambiarEstado(id: string, { estado }: EstadoCitaDto) {
    return this.prisma.transaccion(async (tx) => {
      const cita = await tx.cita.findUniqueOrThrow({ where: { id } });
      const inactiva = ['CANCELADA', 'NO_ASISTIO'].includes(cita.estado);
      // Reactivar una cita vuelve a ocupar su hora, que otra pudo haber tomado.
      if (inactiva && ['CONFIRMADA', 'ATENDIDA'].includes(estado)) {
        await this.exigirLibre(tx, cita, id);
      }
      return tx.cita.update({
        where: { id },
        data: { estado },
        include: conDetalle,
      });
    });
  }

  /** Días con horas libres para la web. No dice quién atiende. */
  async disponibilidadWeb() {
    const configuracion = await this.prisma.configuracionWeb.findFirst();
    if (configuracion?.reservas === false) return [];
    const dia = hoyEnLima();
    const [agendas, duracion] = await Promise.all([
      this.conAgenda(this.prisma, dia, DIAS_DE_RESERVA),
      this.duracion(this.prisma),
    ]);
    const desde = this.primeraHoraWeb();
    return diasDesde(dia, DIAS_DE_RESERVA).flatMap((d) => {
      const horas = new Set(
        agendas.flatMap((a) =>
          horasLibres(d, a, duracion, desde).map((h) => h.toISOString()),
        ),
      );
      return horas.size ? [{ dia: d, horas: [...horas].sort() }] : [];
    });
  }

  /** Reserva desde la web: la toma el optometrista libre con menos citas ese día. */
  async reservarDesdeWeb({
    inicio,
    nombre,
    telefono,
    email,
    motivo,
  }: ReservaDto) {
    const dia = diaEnLima(inicio);
    return this.prisma.transaccionSistema(async (tx) => {
      const configuracion = await tx.configuracionWeb.findFirst();
      if (configuracion?.reservas === false) {
        throw new ConflictException('Las reservas en línea están cerradas.');
      }
      // Dos reservas simultáneas del mismo teléfono se cuentan una tras otra.
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`cita:${telefono}`}))::text`;
      const pendientes = await tx.cita.count({
        where: {
          telefono,
          origen: 'WEB',
          inicio: { gte: new Date() },
          estado: { in: ['SOLICITADA', 'CONFIRMADA'] },
        },
      });
      if (pendientes >= RESERVAS_POR_TELEFONO) {
        throw new ConflictException(
          'Ese teléfono ya tiene citas pendientes. Comunícate con la óptica para cambiarlas.',
        );
      }
      if (dia > sumarDias(hoyEnLima(), DIAS_DE_RESERVA - 1)) {
        throw new BadRequestException('Esa fecha aún no está disponible.');
      }
      const duracion = await this.duracion(tx);
      const fin = new Date(inicio.getTime() + duracion * 60_000);
      // Siempre en el mismo orden: dos reservas a la vez no se traban entre sí.
      const candidatos = (await this.conAgenda(tx, dia, 1)).map((o) => o.id);
      for (const id of candidatos.sort()) await this.bloquear(tx, id);
      // Se vuelve a leer con las agendas ya bloqueadas.
      const [elegido] = (await this.conAgenda(tx, dia, 1))
        .filter((agenda) =>
          horasLibres(dia, agenda, duracion, this.primeraHoraWeb()).some(
            (h) => h.getTime() === inicio.getTime(),
          ),
        )
        .sort((x, y) => x.ocupados.length - y.ocupados.length);
      if (!elegido) {
        throw new ConflictException(
          'Esa hora acaba de ocuparse. Elige otra, por favor.',
        );
      }
      return tx.cita.create({
        data: {
          nombre,
          telefono,
          email,
          motivo,
          inicio,
          fin,
          optometristaId: elegido.id,
          sedeId: elegido.sedeId,
          estado: 'SOLICITADA',
          origen: 'WEB',
          consentimientoEn: new Date(),
        },
        select: {
          inicio: true,
          fin: true,
          sede: { select: { nombre: true, direccion: true } },
        },
      });
    });
  }

  /** Optometristas activos con su horario y sus días bloqueados por venir. */
  horarios({ sedeId }: UsuarioSesion) {
    return this.prisma.usuario.findMany({
      where: { rol: 'OPTOMETRISTA', activo: true, sedeId },
      select: {
        id: true,
        nombre: true,
        horarios: {
          select: { diaSemana: true, desde: true, hasta: true },
          orderBy: [{ diaSemana: 'asc' }, { desde: 'asc' }],
        },
        bloqueos: {
          where: { hasta: { gte: aFecha(hoyEnLima()) } },
          orderBy: { desde: 'asc' },
        },
      },
      orderBy: { nombre: 'asc' },
    });
  }

  async guardarHorario(
    optometristaId: string,
    { tramos }: HorarioDto,
    usuario: UsuarioSesion,
  ) {
    this.exigirPropio(optometristaId, usuario);
    await this.prisma.transaccion(async (tx) => {
      await this.exigirOptometrista(tx, optometristaId);
      await this.bloquear(tx, optometristaId);
      await tx.horarioAtencion.deleteMany({ where: { optometristaId } });
      await tx.horarioAtencion.createMany({
        data: tramos.map((t) => ({ ...t, optometristaId })),
      });
    });
  }

  crearBloqueo(datos: BloqueoDto, usuario: UsuarioSesion) {
    this.exigirPropio(datos.optometristaId, usuario);
    return this.prisma.transaccion(async (tx) => {
      await this.exigirOptometrista(tx, datos.optometristaId);
      await this.bloquear(tx, datos.optometristaId);
      const citas = await tx.cita.count({
        where: {
          optometristaId: datos.optometristaId,
          estado: { in: ['SOLICITADA', 'CONFIRMADA'] },
          inicio: {
            gte: instanteEnLima(datos.desde),
            lt: instanteEnLima(sumarDias(datos.hasta, 1)),
          },
        },
      });
      const bloqueo = await tx.bloqueoAgenda.create({
        data: {
          ...datos,
          desde: aFecha(datos.desde),
          hasta: aFecha(datos.hasta),
        },
      });
      // Las citas ya dadas no se cancelan solas: hay que avisar a cada paciente.
      return { ...bloqueo, citasPendientes: citas };
    });
  }

  async borrarBloqueo(id: string, usuario: UsuarioSesion) {
    await this.prisma.transaccion(async (tx) => {
      const { optometristaId } = await tx.bloqueoAgenda.delete({
        where: { id },
      });
      this.exigirPropio(optometristaId, usuario);
    });
  }

  private exigirPropio(optometristaId: string, { id, rol }: UsuarioSesion) {
    if (rol !== 'ADMINISTRADOR' && id !== optometristaId) {
      throw new ForbiddenException();
    }
  }

  private async exigirOptometrista(tx: Tx, id: string) {
    const optometrista = await tx.usuario.findFirst({
      where: { id, rol: 'OPTOMETRISTA', activo: true },
    });
    if (!optometrista) {
      throw new BadRequestException('Elige un optometrista activo.');
    }
    return optometrista;
  }

  private async reservarTurno(
    tx: Tx,
    turno: { optometristaId: string; inicio: Date; fin: Date },
    citaId?: string,
  ) {
    if (turno.inicio < new Date()) {
      throw new BadRequestException('Esa hora ya pasó.');
    }
    const optometrista = await this.exigirOptometrista(
      tx,
      turno.optometristaId,
    );
    await this.exigirLibre(tx, turno, citaId);
    return optometrista;
  }

  private async exigirLibre(
    tx: Tx,
    {
      optometristaId,
      inicio,
      fin,
    }: { optometristaId: string; inicio: Date; fin: Date },
    citaId?: string,
  ) {
    await this.bloquear(tx, optometristaId);
    const dia = aFecha(diaEnLima(inicio));
    const cruce = await tx.cita.findFirst({
      where: {
        ...ACTIVAS,
        optometristaId,
        id: { not: citaId },
        inicio: { lt: fin },
        fin: { gt: inicio },
      },
    });
    if (cruce) {
      throw new ConflictException(
        `Esa hora se cruza con la cita de ${cruce.nombre}.`,
      );
    }
    const bloqueo = await tx.bloqueoAgenda.findFirst({
      where: { optometristaId, desde: { lte: dia }, hasta: { gte: dia } },
    });
    if (bloqueo) {
      throw new ConflictException('El optometrista no atiende ese día.');
    }
  }

  /** Quien escribe en una agenda la bloquea antes, para que nadie tome la misma hora. */
  private async bloquear(tx: Tx, optometristaId: string) {
    await tx.$queryRaw`SELECT id FROM "Usuario" WHERE id = ${optometristaId} FOR NO KEY UPDATE`;
  }

  private primeraHoraWeb = () =>
    new Date(Date.now() + HORAS_DE_ANTICIPACION * 60 * 60 * 1000);

  private rango = (dia: string, dias: number) => ({
    gte: instanteEnLima(dia),
    lt: instanteEnLima(sumarDias(dia, dias)),
  });

  private async duracion(tx: Tx) {
    return (await tx.configuracionWeb.findFirst())?.duracionCita ?? 30;
  }

  private async conAgenda(
    tx: Tx,
    dia: string,
    dias: number,
    where: Prisma.UsuarioWhereInput = {},
  ) {
    const optometristas = await tx.usuario.findMany({
      where: {
        ...where,
        rol: 'OPTOMETRISTA',
        activo: true,
        sede: { activa: true },
      },
      select: {
        id: true,
        nombre: true,
        sedeId: true,
        horarios: true,
        bloqueos: {
          where: {
            desde: { lte: aFecha(sumarDias(dia, dias - 1)) },
            hasta: { gte: aFecha(dia) },
          },
        },
        citas: {
          where: { ...ACTIVAS, inicio: this.rango(dia, dias) },
          select: { inicio: true, fin: true },
        },
      },
      orderBy: { nombre: 'asc' },
    });
    return optometristas.map(({ citas, ...o }) => ({ ...o, ocupados: citas }));
  }
}

import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { CajaService } from '../caja/caja.service.js';
import { aFecha, hoyEnLima } from '../comun/fechas.js';
import { paginas } from '../comun/paginas.js';
import {
  Prisma,
  type Receta,
  type Venta,
  type VentaLinea,
} from '../generated/prisma/client.js';
import type {
  MetodoPago,
  Ojo,
  OrigenLuna,
  TipoArticulo,
  TipoVision,
} from '../generated/prisma/enums.js';
import {
  KardexService,
  type MovimientoArticulo,
} from '../inventario/kardex.service.js';
import { claveMedida, textoMedida } from '../inventario/medidas.js';
import { lunasSinCortar } from '../ordenes/estados.js';
import { OrdenesService } from '../ordenes/ordenes.service.js';
import { coincide } from '../pacientes/pacientes.service.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';
import {
  type LunaPedida,
  lunaDeReceta,
  precioDeLista,
} from './lunas-de-receta.js';
import { leerNumeroVenta, numeroVenta } from './numero.js';
import { crearVentaPdf } from './venta-pdf.js';
import type {
  AnularDto,
  ConfirmarDto,
  DevolucionDto,
  FiltrosVentasDto,
  OpcionesLunasDto,
  PagoDto,
  VentaDto,
} from './ventas.dto.js';

const POR_PAGINA = 30;
/** Días que se respeta el precio de una cotización. */
const DIAS_VALIDEZ = 15;
const OJOS: Ojo[] = ['OD', 'OI'];
const cero = new Prisma.Decimal(0);

const NOMBRE_VISION: Record<TipoVision, string> = {
  MONOFOCAL: 'monofocal',
  BIFOCAL: 'bifocal',
  PROGRESIVO: 'progresiva',
  OCUPACIONAL: 'ocupacional',
};
const NOMBRE_ARTICULO: Record<TipoArticulo, string> = {
  MONTURA: 'Montura',
  ACCESORIO: '',
  LENTE_CONTACTO: 'Lentes de contacto',
};

const paciente = {
  select: {
    id: true,
    nombres: true,
    apellidos: true,
    telefono: true,
    tipoDocumento: true,
    numeroDocumento: true,
  },
} as const;
const nombre = { select: { nombre: true } } as const;

const enLista = {
  id: true,
  numero: true,
  fecha: true,
  validaHasta: true,
  estado: true,
  total: true,
  saldo: true,
  paciente,
  vendedor: nombre,
} satisfies Prisma.VentaSelect;

const detalle = {
  ...enLista,
  creadaEn: true,
  recetaId: true,
  subtotal: true,
  descuento: true,
  devuelto: true,
  pagado: true,
  monturaPropia: true,
  observaciones: true,
  motivoAnulada: true,
  sede: { select: { nombre: true, direccion: true } },
  // Sin costoUnitario: el vendedor no ve costos.
  lineas: {
    select: {
      id: true,
      tipo: true,
      descripcion: true,
      cantidad: true,
      devueltas: true,
      precioUnitario: true,
      importe: true,
      articuloId: true,
      servicioId: true,
      calidadId: true,
      tipoVision: true,
      ojo: true,
      esfera: true,
      cilindro: true,
      articulo: { select: { stock: true } },
    },
    orderBy: { posicion: 'asc' },
  },
  pagos: {
    select: {
      id: true,
      metodo: true,
      monto: true,
      referencia: true,
      fecha: true,
      usuario: nombre,
    },
    orderBy: { fecha: 'asc' },
  },
  ordenes: {
    select: {
      id: true,
      codigo: true,
      estado: true,
      garantia: true,
      fechaPrometida: true,
      fechaEntrega: true,
    },
    orderBy: { creadaEn: 'asc' },
  },
  devoluciones: {
    select: {
      id: true,
      tipo: true,
      motivo: true,
      importe: true,
      fecha: true,
      usuario: nombre,
      lineas: {
        select: {
          id: true,
          cantidad: true,
          reingresa: true,
          linea: { select: { descripcion: true } },
        },
      },
    },
    orderBy: { fecha: 'asc' },
  },
} satisfies Prisma.VentaSelect;

export type VentaCompleta = Prisma.VentaGetPayload<{ select: typeof detalle }>;

/** Una línea de luna con lo que hace falta para buscarla en el stock. */
type LineaLuna = {
  id: string;
  ojo: Ojo;
  esfera: number;
  cilindro: number;
  soloLaboratorio: boolean;
};

type Movimiento = { tipo: 'VENTA' | 'GARANTIA'; documento: string };

@Injectable()
export class VentasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly kardex: KardexService,
    private readonly caja: CajaService,
    private readonly ordenes: OrdenesService,
  ) {}

  // Consultas -----------------------------------------------------------------

  async listar({ sedeId }: UsuarioSesion, filtros: FiltrosVentasDto) {
    const { estado, desde, hasta, pagina } = filtros;
    const buscar = filtros.buscar.trim();
    const numero = leerNumeroVenta(buscar);
    const where: Prisma.VentaWhereInput = {
      sedeId,
      estado,
      fecha: { gte: desde, lt: hasta },
      ...(buscar && {
        OR: [
          { paciente: coincide(buscar) },
          ...(numero === null ? [] : [{ numero }]),
        ],
      }),
    };
    const [total, ventas] = await Promise.all([
      this.prisma.venta.count({ where }),
      this.prisma.venta.findMany({
        where,
        select: enLista,
        orderBy: [{ fecha: 'desc' }, { numero: 'desc' }],
        skip: (pagina - 1) * POR_PAGINA,
        take: POR_PAGINA,
      }),
    ]);
    return { total, pagina, paginas: paginas(total, POR_PAGINA), ventas };
  }

  /** Lo que debe cada paciente, de la deuda más antigua a la más nueva (RF-37). */
  async porCobrar({ sedeId }: UsuarioSesion) {
    const ventas = await this.prisma.venta.findMany({
      where: { sedeId, estado: 'PENDIENTE_PAGO' },
      select: {
        ...enLista,
        ordenes: {
          select: { id: true, codigo: true, estado: true },
          orderBy: { creadaEn: 'asc' },
        },
      },
      orderBy: { fecha: 'asc' },
    });
    const porPaciente = new Map<string | null, typeof ventas>();
    for (const venta of ventas) {
      const clave = venta.paciente?.id ?? null;
      porPaciente.set(clave, [...(porPaciente.get(clave) ?? []), venta]);
    }
    const sumar = (lista: { saldo: Prisma.Decimal }[]) =>
      lista.reduce((suma, v) => suma.plus(v.saldo), cero);
    return {
      total: sumar(ventas),
      cuentas: [...porPaciente.values()].map((suyas) => ({
        paciente: suyas[0].paciente,
        saldo: sumar(suyas),
        ventas: suyas,
      })),
    };
  }

  async obtener({ sedeId }: UsuarioSesion, id: string) {
    const venta = await this.prisma.venta.findUniqueOrThrow({
      where: { id, sedeId },
      select: detalle,
    });
    if (venta.estado !== 'COTIZACION') return { ...venta, lunas: [] };
    // Para saber, antes de confirmar, qué hay y qué se pide al laboratorio.
    const [primera, ...resto] = venta.lineas.filter((l) => l.tipo === 'LUNA');
    if (!primera) return { ...venta, lunas: [] };
    const receta = await this.prisma.receta.findUniqueOrThrow({
      where: { id: venta.recetaId! },
    });
    const lunas = [primera, ...resto].map((l) => aLineaLuna(l, receta));
    const stock = await this.stockDe(
      this.prisma,
      {
        sedeId,
        calidadId: primera.calidadId!,
        tipoVision: primera.tipoVision!,
      },
      lunas,
    );
    return {
      ...venta,
      lunas: repartir(lunas, stock).map(({ luna, origen }) => ({
        ojo: luna.ojo,
        origen,
      })),
    };
  }

  async pdf(usuario: UsuarioSesion, id: string) {
    const venta = await this.prisma.venta.findUniqueOrThrow({
      where: { id, sedeId: usuario.sedeId },
      select: detalle,
    });
    return { venta, contenido: await crearVentaPdf(venta) };
  }

  /** Precio y disponibilidad de las lunas de una receta en cada calidad. */
  async opcionesDeLunas({ sedeId }: UsuarioSesion, datos: OpcionesLunasDto) {
    const receta = await this.prisma.receta.findUniqueOrThrow({
      where: { id: datos.recetaId },
      include: { paciente },
    });
    const { uso } = datos;
    const tipoVision = datos.tipoVision ?? receta.tipoVision;
    const lunas = OJOS.map((ojo) => lunaDeReceta(receta, ojo, tipoVision, uso));
    const calidades = await this.prisma.calidadLuna.findMany({
      where: { activa: true },
      select: { id: true, nombre: true, precios: { where: { tipoVision } } },
      orderBy: { nombre: 'asc' },
    });
    return {
      paciente: receta.paciente,
      tipoVision,
      uso,
      lunas,
      calidades: await Promise.all(
        calidades.map(async ({ precios, ...calidad }) => {
          const stock = await this.stockDe(
            this.prisma,
            { sedeId, calidadId: calidad.id, tipoVision },
            lunas,
          );
          return {
            ...calidad,
            ojos: repartir(lunas, stock).map(({ luna, origen }) => ({
              ojo: luna.ojo,
              origen,
              precio: precioDeLista(precios, luna),
            })),
          };
        }),
      ),
    };
  }

  // Cotización ----------------------------------------------------------------

  async cotizar(usuario: UsuarioSesion, datos: VentaDto) {
    const { id } = await this.prisma.transaccion(async (tx) => {
      const { lineas, ...venta } = await this.preparar(tx, usuario, datos);
      return tx.venta.create({
        data: {
          ...venta,
          sedeId: usuario.sedeId,
          vendedorId: usuario.id,
          lineas: { create: lineas },
        },
        select: { id: true },
      });
    });
    return this.obtener(usuario, id);
  }

  async editar(usuario: UsuarioSesion, id: string, datos: VentaDto) {
    await this.prisma.transaccion(async (tx) => {
      const previa = await this.bloquear(tx, usuario, id);
      if (previa.estado !== 'COTIZACION') {
        throw new ConflictException(
          'Solo se puede cambiar una cotización: esta venta ya se confirmó o se anuló.',
        );
      }
      const { lineas, ...venta } = await this.preparar(
        tx,
        usuario,
        datos,
        previa,
      );
      await tx.ventaLinea.deleteMany({ where: { ventaId: id } });
      await tx.venta.update({
        where: { id },
        data: { ...venta, lineas: { create: lineas } },
      });
    });
    return this.obtener(usuario, id);
  }

  /** Arma las líneas con los precios de lista y comprueba el descuento. */
  private async preparar(
    tx: Tx,
    usuario: UsuarioSesion,
    datos: VentaDto,
    previa?: Venta,
  ) {
    const { recetaId, monturaPropia, observaciones } = datos;
    const receta = recetaId
      ? await tx.receta.findUniqueOrThrow({ where: { id: recetaId } })
      : null;
    if (receta && datos.pacienteId && datos.pacienteId !== receta.pacienteId) {
      throw new BadRequestException('La receta es de otro paciente.');
    }
    const lineas = [
      ...(receta ? await this.lineasDeLunas(tx, receta, datos.lunas) : []),
      ...(await this.lineasDeArticulos(tx, usuario, datos.articulos)),
      ...(await this.lineasDeServicios(tx, datos.servicios)),
    ].map((linea, posicion) => ({
      ...linea,
      posicion,
      importe: linea.precioUnitario.times(linea.cantidad),
    }));
    const subtotal = lineas.reduce((suma, l) => suma.plus(l.importe), cero);
    const descuento = new Prisma.Decimal(datos.descuento);
    await this.exigirDescuento(tx, usuario, subtotal, descuento, previa);
    const validaHasta = aFecha(hoyEnLima());
    validaHasta.setUTCDate(validaHasta.getUTCDate() + DIAS_VALIDEZ);
    return {
      pacienteId: receta?.pacienteId ?? datos.pacienteId ?? null,
      recetaId: receta?.id ?? null,
      monturaPropia,
      observaciones,
      validaHasta,
      subtotal,
      descuento,
      total: subtotal.minus(descuento),
      lineas,
    };
  }

  private async lineasDeLunas(
    tx: Tx,
    receta: Receta,
    lunas: VentaDto['lunas'],
  ) {
    if (!lunas) return [];
    const { calidadId, tipoVision, uso, ojos } = lunas;
    const calidad = await tx.calidadLuna.findUniqueOrThrow({
      where: { id: calidadId },
      include: { precios: { where: { tipoVision } } },
    });
    if (!calidad.activa) {
      throw new BadRequestException(
        `La calidad ${calidad.nombre} está inactiva.`,
      );
    }
    return ojos.map((ojo) => {
      const luna = lunaDeReceta(receta, ojo, tipoVision, uso);
      const precio =
        precioDeLista(calidad.precios, luna) ?? lunas.precioUnitario;
      if (!precio) {
        throw new BadRequestException(
          `${calidad.nombre} no tiene precio de lista para la medida del ${ojo}: escribe el precio por luna.`,
        );
      }
      return {
        tipo: 'LUNA' as const,
        descripcion: describirLuna(calidad.nombre, tipoVision, uso, luna),
        cantidad: 1,
        precioUnitario: new Prisma.Decimal(precio),
        calidadId,
        tipoVision,
        ojo,
        esfera: luna.esfera,
        cilindro: luna.cilindro,
        eje: luna.eje,
        adicion: luna.adicion,
      };
    });
  }

  private async lineasDeArticulos(
    tx: Tx,
    { sedeId }: UsuarioSesion,
    pedidos: VentaDto['articulos'],
  ) {
    const cantidades = sumarPorId(
      pedidos.map((p) => ({ id: p.articuloId, cantidad: p.cantidad })),
    );
    const articulos = await tx.articulo.findMany({
      where: { id: { in: [...cantidades.keys()] }, sedeId, activo: true },
    });
    if (articulos.length < cantidades.size) {
      throw new BadRequestException(
        'Uno de los artículos ya no está a la venta: quítalo y vuelve a elegirlo.',
      );
    }
    const porId = new Map(articulos.map((a) => [a.id, a]));
    return [...cantidades].map(([articuloId, cantidad]) => {
      const a = porId.get(articuloId)!;
      return {
        tipo: 'ARTICULO' as const,
        articuloId,
        cantidad,
        precioUnitario: a.precio,
        descripcion: [
          NOMBRE_ARTICULO[a.tipo],
          a.marca,
          a.modelo,
          a.color,
          a.talla,
          a.graduacion,
        ]
          .filter(Boolean)
          .join(' '),
      };
    });
  }

  private async lineasDeServicios(tx: Tx, pedidos: VentaDto['servicios']) {
    const cantidades = sumarPorId(
      pedidos.map((p) => ({ id: p.servicioId, cantidad: p.cantidad })),
    );
    const servicios = await tx.servicio.findMany({
      where: { id: { in: [...cantidades.keys()] }, activo: true },
    });
    if (servicios.length < cantidades.size) {
      throw new BadRequestException(
        'Uno de los servicios ya no se ofrece: quítalo y vuelve a elegirlo.',
      );
    }
    return servicios.map((s) => ({
      tipo: 'SERVICIO' as const,
      servicioId: s.id,
      cantidad: cantidades.get(s.id)!,
      precioUnitario: s.precio,
      descripcion: s.nombre,
    }));
  }

  /**
   * Un descuento mayor al límite del rol lo pone el administrador en la
   * cotización; el vendedor puede conservar ese porcentaje al corregirla.
   */
  private async exigirDescuento(
    tx: Tx,
    { rol }: UsuarioSesion,
    subtotal: Prisma.Decimal,
    descuento: Prisma.Decimal,
    previa?: Venta,
  ) {
    if (descuento.isZero()) return;
    if (descuento.greaterThan(subtotal)) {
      throw new BadRequestException('El descuento supera el importe.');
    }
    const { porcentaje } = await tx.limiteDescuento.findUniqueOrThrow({
      where: { rol },
    });
    const limite = subtotal.times(porcentaje).dividedBy(100);
    const autorizado = previa?.subtotal.greaterThan(0)
      ? subtotal.times(previa.descuento).dividedBy(previa.subtotal)
      : cero;
    const maximo = Prisma.Decimal.max(limite, autorizado).toDecimalPlaces(2);
    if (descuento.greaterThan(maximo)) {
      throw new BadRequestException(
        `Tu rol puede descontar hasta ${porcentaje.toNumber()} % (S/ ${limite.toFixed(2)}). Guarda la cotización sin ese descuento y pide al administrador que lo ponga.`,
      );
    }
  }

  // Venta ---------------------------------------------------------------------

  /** Descuenta el stock, cobra el adelanto y crea la orden, todo o nada (RF-21, RF-31, RF-38). */
  async confirmar(usuario: UsuarioSesion, id: string, datos: ConfirmarDto) {
    await this.prisma.transaccion(async (tx) => {
      const venta = await this.bloquear(tx, usuario, id);
      if (venta.estado !== 'COTIZACION') {
        throw new ConflictException('Esta venta ya se confirmó o se anuló.');
      }
      if (venta.validaHasta < aFecha(hoyEnLima())) {
        throw new ConflictException(
          'La cotización venció: ábrela con «Cambiar» y guárdala para actualizar los precios.',
        );
      }
      const lineas = await tx.ventaLinea.findMany({
        where: { ventaId: id },
        orderBy: { posicion: 'asc' },
        include: { articulo: { select: { costoPromedio: true } } },
      });
      const movimiento = {
        tipo: 'VENTA' as const,
        documento: numeroVenta(venta.numero),
      };

      const lunas = lineas.filter((l) => l.tipo === 'LUNA');
      if (lunas.length > 0 && !datos.orden) {
        throw new BadRequestException(
          'Indica para qué fecha se promete el trabajo.',
        );
      }
      const tomadas = await this.tomarLunas(
        tx,
        venta,
        lunas,
        datos.laboratorio,
        movimiento,
      );
      const articulos = lineas.filter((l) => l.articuloId);
      await this.kardex.registrarArticulos(
        tx,
        articulos.map((l) => ({
          ...movimiento,
          articuloId: l.articuloId!,
          cantidad: -l.cantidad,
        })),
      );
      const costos = [
        ...tomadas.map((t) => ({ id: t.lineaId, costoUnitario: t.costo })),
        ...articulos.map((l) => ({
          id: l.id,
          costoUnitario: l.articulo!.costoPromedio,
        })),
      ];
      for (const { id: lineaId, costoUnitario } of costos) {
        await tx.ventaLinea.update({
          where: { id: lineaId },
          data: { costoUnitario },
        });
      }

      await this.cobrar(
        tx,
        usuario,
        { ...venta, saldo: venta.total },
        datos.pagos,
        { fecha: new Date() },
      );
      if (tomadas.length > 0) {
        await this.ordenes.crear(tx, {
          ...datos.orden!,
          ventaId: id,
          recetaId: venta.recetaId!,
          usuarioId: usuario.id,
          lunas: tomadas.map(({ lineaId, origen }) => ({ lineaId, origen })),
        });
      }
    });
    return this.obtener(usuario, id);
  }

  async pagar(usuario: UsuarioSesion, id: string, pagos: PagoDto[]) {
    await this.prisma.transaccion(async (tx) => {
      const venta = await this.bloquear(tx, usuario, id);
      if (venta.estado !== 'PENDIENTE_PAGO') {
        throw new ConflictException('Esta venta no tiene saldo por cobrar.');
      }
      await this.cobrar(tx, usuario, venta, pagos);
    });
    return this.obtener(usuario, id);
  }

  /**
   * Anula la venta entera: devuelve el dinero y regresa al stock los artículos y
   * las lunas que aún no se cortaron. Con el trabajo ya entregado se usa `devolver`.
   */
  async anular(
    usuario: UsuarioSesion,
    id: string,
    { motivo, metodoReembolso }: AnularDto,
  ) {
    await this.prisma.transaccion(async (tx) => {
      const venta = await this.bloquear(tx, usuario, id);
      if (venta.estado === 'ANULADA') {
        throw new ConflictException('Esta venta ya está anulada.');
      }
      const ordenes = await tx.ordenTrabajo.findMany({
        where: { ventaId: id },
        include: { lunas: { include: { linea: true } } },
      });
      if (ordenes.some((o) => o.estado === 'ENTREGADA')) {
        throw new ConflictException(
          'El trabajo ya se entregó: registra una devolución.',
        );
      }
      const abiertas = ordenes.filter((o) => o.estado !== 'ANULADA');
      const documento = numeroVenta(venta.numero);
      if (venta.estado !== 'COTIZACION') {
        await this.regresarLunas(
          tx,
          venta,
          abiertas
            .filter((o) => lunasSinCortar(o.estado))
            .flatMap((o) => o.lunas)
            .filter((l) => l.origen === 'STOCK')
            .map((l) => l.linea),
        );
        const lineas = await tx.ventaLinea.findMany({
          where: { ventaId: id, tipo: 'ARTICULO' },
        });
        await this.regresarArticulos(
          tx,
          lineas
            .filter((l) => l.cantidad > l.devueltas)
            .map((l) => ({
              articuloId: l.articuloId!,
              cantidad: l.cantidad - l.devueltas,
            })),
          documento,
          motivo,
        );
      }
      for (const orden of abiertas) {
        await this.ordenes.pasarA(tx, usuario, orden.id, 'ANULADA', motivo);
      }
      await this.reembolsar(tx, usuario, venta, venta.pagado, metodoReembolso);
      await tx.venta.update({
        where: { id },
        data: { estado: 'ANULADA', motivoAnulada: motivo, pagado: 0, saldo: 0 },
      });
    });
    return this.obtener(usuario, id);
  }

  /** Devolución con reembolso, o reposición sin costo por garantía (RF-36). */
  async devolver(usuario: UsuarioSesion, id: string, datos: DevolucionDto) {
    await this.prisma.transaccion(async (tx) => {
      const venta = await this.bloquear(tx, usuario, id);
      if (venta.estado !== 'PENDIENTE_PAGO' && venta.estado !== 'PAGADA') {
        throw new ConflictException(
          'Solo se devuelve lo de una venta vigente.',
        );
      }
      const todas = await tx.ventaLinea.findMany({
        where: { ventaId: id },
        include: {
          enOrdenes: { select: { orden: { select: { estado: true } } } },
        },
      });
      const elegidas = datos.lineas.map((pedida) => {
        const linea = todas.find((l) => l.id === pedida.lineaId);
        if (!linea) {
          throw new BadRequestException('Una línea no es de esta venta.');
        }
        if (pedida.cantidad > linea.cantidad - linea.devueltas) {
          throw new ConflictException(
            `De «${linea.descripcion}» quedan ${linea.cantidad - linea.devueltas} por devolver.`,
          );
        }
        if (
          linea.enOrdenes.some(
            ({ orden }) => !['ENTREGADA', 'ANULADA'].includes(orden.estado),
          )
        ) {
          throw new ConflictException(
            'El trabajo de esas lunas todavía no se entrega: corrige la orden, o anula la venta.',
          );
        }
        if (pedida.reingresa && linea.tipo !== 'ARTICULO') {
          throw new BadRequestException(
            'Una luna cortada o un servicio no vuelven al stock.',
          );
        }
        return { ...pedida, linea };
      });

      const importe =
        datos.tipo === 'DEVOLUCION'
          ? await this.aceptarDevolucion(
              tx,
              usuario,
              venta,
              todas,
              elegidas,
              datos,
            )
          : await this.reponer(tx, usuario, venta, elegidas, datos);
      await tx.devolucion.create({
        data: {
          ventaId: id,
          tipo: datos.tipo,
          motivo: datos.motivo,
          importe,
          usuarioId: usuario.id,
          lineas: { create: datos.lineas },
        },
      });
    });
    return this.obtener(usuario, id);
  }

  private async aceptarDevolucion(
    tx: Tx,
    usuario: UsuarioSesion,
    venta: Venta,
    todas: VentaLinea[],
    elegidas: { linea: VentaLinea; cantidad: number; reingresa: boolean }[],
    { motivo, metodoReembolso }: DevolucionDto,
  ) {
    await this.regresarArticulos(
      tx,
      elegidas
        .filter((e) => e.reingresa)
        .map((e) => ({
          articuloId: e.linea.articuloId!,
          cantidad: e.cantidad,
        })),
      numeroVenta(venta.numero),
      motivo,
    );
    for (const { linea, cantidad } of elegidas) {
      await tx.ventaLinea.update({
        where: { id: linea.id },
        data: { devueltas: { increment: cantidad } },
      });
    }
    // Todo lo devuelto hasta ahora, con la parte del descuento que le toca. Se
    // calcula sobre el acumulado para que el redondeo no pierda céntimos.
    const bruto = todas.reduce((suma, l) => {
      const ahora = elegidas.find((e) => e.linea.id === l.id)?.cantidad ?? 0;
      return suma.plus(l.precioUnitario.times(l.devueltas + ahora));
    }, cero);
    const devuelto = venta.subtotal.isZero()
      ? cero
      : bruto.times(venta.total).dividedBy(venta.subtotal).toDecimalPlaces(2);
    const porPagar = venta.total.minus(devuelto);
    const reembolso = Prisma.Decimal.max(venta.pagado.minus(porPagar), 0);
    await this.reembolsar(tx, usuario, venta, reembolso, metodoReembolso);
    const pagado = venta.pagado.minus(reembolso);
    const saldo = porPagar.minus(pagado);
    await tx.venta.update({
      where: { id: venta.id },
      data: { devuelto, pagado, saldo, estado: estadoSegun(saldo) },
    });
    return devuelto.minus(venta.devuelto);
  }

  private async reponer(
    tx: Tx,
    usuario: UsuarioSesion,
    venta: Venta,
    elegidas: { linea: VentaLinea; cantidad: number }[],
    { motivo, orden, laboratorio }: DevolucionDto,
  ) {
    if (elegidas.some((e) => e.linea.tipo === 'SERVICIO')) {
      throw new BadRequestException('Un servicio no se repone por garantía.');
    }
    const movimiento = {
      tipo: 'GARANTIA' as const,
      documento: numeroVenta(venta.numero),
    };
    const lunas = elegidas.flatMap(({ linea }) =>
      linea.tipo === 'LUNA' ? [linea] : [],
    );
    if (lunas.length > 0 && !orden) {
      throw new BadRequestException(
        'Indica para qué fecha se promete la reposición de las lunas.',
      );
    }
    const tomadas = await this.tomarLunas(
      tx,
      venta,
      lunas,
      laboratorio,
      movimiento,
      motivo,
    );
    await this.kardex.registrarArticulos(
      tx,
      elegidas
        .filter((e) => e.linea.articuloId)
        .map((e) => ({
          ...movimiento,
          articuloId: e.linea.articuloId!,
          cantidad: -e.cantidad,
          motivo,
        })),
    );
    if (tomadas.length > 0) {
      await this.ordenes.crear(tx, {
        ...orden!,
        observaciones: [`Garantía: ${motivo}`, orden!.observaciones]
          .filter(Boolean)
          .join('. '),
        garantia: true,
        ventaId: venta.id,
        recetaId: venta.recetaId!,
        usuarioId: usuario.id,
        lunas: tomadas.map(({ lineaId, origen }) => ({ lineaId, origen })),
      });
    }
    return cero;
  }

  // Stock ---------------------------------------------------------------------

  /** Unidades de cada medida, por su `claveMedida`. */
  private async stockDe(
    tx: Tx,
    producto: { sedeId: string; calidadId: string; tipoVision: TipoVision },
    lunas: { esfera: number; cilindro: number }[],
  ) {
    const variantes = await tx.lunaVariante.findMany({
      where: {
        ...producto,
        OR: lunas.map(({ esfera, cilindro }) => ({ esfera, cilindro })),
      },
    });
    return new Map(variantes.map((v) => [claveMedida(v), v]));
  }

  /**
   * Saca del stock las lunas que hay, y marca las demás para el laboratorio. Si
   * falta una que el vendedor no aceptó pedir, no hace nada y responde 409: la
   * fecha que prometió contaba con ella.
   */
  private async tomarLunas(
    tx: Tx,
    venta: Venta,
    lineas: VentaLinea[],
    aceptadas: Ojo[],
    { tipo, documento }: Movimiento,
    motivo?: string,
  ): Promise<
    { lineaId: string; origen: OrigenLuna; costo: Prisma.Decimal | null }[]
  > {
    if (lineas.length === 0) return [];
    const { calidadId, tipoVision } = lineas[0];
    const receta = await tx.receta.findUniqueOrThrow({
      where: { id: venta.recetaId! },
    });
    const lunas = lineas.map((l) => aLineaLuna(l, receta));
    const producto = {
      sedeId: venta.sedeId,
      calidadId: calidadId!,
      tipoVision: tipoVision!,
    };
    // Se bloquean antes de mirar cuántas hay: otra venta puede querer la misma.
    const ids = [...(await this.stockDe(tx, producto, lunas)).values()].map(
      (v) => v.id,
    );
    if (ids.length > 0) {
      await tx.$queryRaw`
        SELECT 1 FROM "LunaVariante" WHERE "id" IN (${Prisma.join(ids)})
        ORDER BY "id" FOR UPDATE`;
    }
    const stock = await this.stockDe(tx, producto, lunas);
    const reparto = repartir(lunas, stock);
    const falta = reparto.find(
      ({ luna, origen }) =>
        origen === 'LABORATORIO' && !aceptadas.includes(luna.ojo),
    );
    if (falta) {
      throw new ConflictException(
        `No hay stock de la luna ${falta.luna.ojo} (${textoMedida(falta.luna)}). Revisa la fecha y confirma que se pedirá al laboratorio.`,
      );
    }
    const tomadas = reparto.map(({ luna, origen }) => ({
      lineaId: luna.id,
      origen,
      variante: origen === 'STOCK' ? stock.get(claveMedida(luna))! : null,
    }));
    await this.kardex.registrar(
      tx,
      tomadas.flatMap(({ variante }) =>
        variante
          ? {
              lunaVarianteId: variante.id,
              tipo,
              cantidad: -1,
              documento,
              motivo,
            }
          : [],
      ),
    );
    return tomadas.map(({ variante, ...t }) => ({
      ...t,
      costo: variante?.costoPromedio ?? null,
    }));
  }

  private async regresarLunas(tx: Tx, venta: Venta, lineas: VentaLinea[]) {
    if (lineas.length === 0) return;
    const { calidadId, tipoVision } = lineas[0];
    const stock = await this.stockDe(
      tx,
      {
        sedeId: venta.sedeId,
        calidadId: calidadId!,
        tipoVision: tipoVision!,
      },
      lineas.map((l) => ({
        esfera: l.esfera!.toNumber(),
        cilindro: l.cilindro!.toNumber(),
      })),
    );
    await this.kardex.registrar(
      tx,
      lineas.map((l) => ({
        lunaVarianteId: stock.get(claveMedida(l))!.id,
        tipo: 'DEVOLUCION',
        cantidad: 1,
        documento: numeroVenta(venta.numero),
        motivo: 'Venta anulada',
      })),
    );
  }

  /** Regresa las unidades a los mismos lotes de los que salieron en esa venta. */
  private async regresarArticulos(
    tx: Tx,
    articulos: { articuloId: string; cantidad: number }[],
    documento: string,
    motivo: string,
  ) {
    if (articulos.length === 0) return;
    const salidas = await tx.movimientoInventario.groupBy({
      by: ['articuloId', 'loteId'],
      where: {
        articuloId: { in: articulos.map((a) => a.articuloId) },
        documento,
        tipo: { in: ['VENTA', 'DEVOLUCION'] },
      },
      _sum: { cantidad: true },
    });
    const movimientos: MovimientoArticulo[] = [];
    for (const { articuloId, cantidad } of articulos) {
      let resta = cantidad;
      for (const salida of salidas.filter((s) => s.articuloId === articuloId)) {
        const toma = Math.min(resta, -(salida._sum.cantidad ?? 0));
        if (toma <= 0) continue;
        resta -= toma;
        movimientos.push({
          articuloId,
          loteId: salida.loteId ?? undefined,
          tipo: 'DEVOLUCION',
          cantidad: toma,
          documento,
          motivo,
        });
      }
    }
    await this.kardex.registrarArticulos(tx, movimientos);
  }

  // Dinero --------------------------------------------------------------------

  /** Registra los pagos en la caja abierta y actualiza lo que falta pagar. */
  private async cobrar(
    tx: Tx,
    usuario: UsuarioSesion,
    venta: Venta,
    pagos: PagoDto[],
    cambios: { fecha?: Date } = {},
  ) {
    const monto = pagos.reduce((suma, p) => suma.plus(p.monto), cero);
    if (monto.greaterThan(venta.saldo)) {
      throw new BadRequestException(
        `Los pagos suman S/ ${monto.toFixed(2)} y solo falta cobrar S/ ${venta.saldo.toFixed(2)}.`,
      );
    }
    if (pagos.length > 0) {
      const cajaId = await this.caja.exigirAbierta(tx, venta.sedeId);
      await tx.pago.createMany({
        data: pagos.map((p) => ({
          ...p,
          ventaId: venta.id,
          cajaId,
          usuarioId: usuario.id,
        })),
      });
    }
    const saldo = venta.saldo.minus(monto);
    await tx.venta.update({
      where: { id: venta.id },
      data: {
        ...cambios,
        pagado: venta.pagado.plus(monto),
        saldo,
        estado: estadoSegun(saldo),
      },
    });
  }

  private async reembolsar(
    tx: Tx,
    usuario: UsuarioSesion,
    venta: Venta,
    monto: Prisma.Decimal,
    metodo?: MetodoPago | null,
  ) {
    if (monto.isZero()) return;
    if (!metodo) {
      throw new BadRequestException(
        `Indica cómo se devuelven S/ ${monto.toFixed(2)} al cliente.`,
      );
    }
    const cajaId = await this.caja.exigirAbierta(tx, venta.sedeId);
    if (metodo === 'EFECTIVO') {
      await this.caja.exigirEfectivo(tx, cajaId, monto);
    }
    await tx.pago.create({
      data: {
        ventaId: venta.id,
        cajaId,
        metodo,
        monto: monto.negated(),
        usuarioId: usuario.id,
      },
    });
  }

  private async bloquear(tx: Tx, { sedeId }: UsuarioSesion, id: string) {
    await tx.$queryRaw`SELECT 1 FROM "Venta" WHERE "id" = ${id} FOR UPDATE`;
    return tx.venta.findUniqueOrThrow({ where: { id, sedeId } });
  }
}

const estadoSegun = (saldo: Prisma.Decimal) =>
  saldo.isZero() ? ('PAGADA' as const) : ('PENDIENTE_PAGO' as const);

const sumarPorId = (pedidos: { id: string; cantidad: number }[]) => {
  const suma = new Map<string, number>();
  for (const { id, cantidad } of pedidos) {
    suma.set(id, (suma.get(id) ?? 0) + cantidad);
  }
  return suma;
};

function aLineaLuna(
  linea: Pick<VentaLinea, 'id' | 'ojo' | 'esfera' | 'cilindro' | 'tipoVision'>,
  receta: Receta,
): LineaLuna {
  const ojo = linea.ojo!;
  const prisma = receta[ojo === 'OD' ? 'odPrisma' : 'oiPrisma'];
  return {
    id: linea.id,
    ojo,
    esfera: linea.esfera!.toNumber(),
    cilindro: linea.cilindro!.toNumber(),
    soloLaboratorio:
      linea.tipoVision !== 'MONOFOCAL' || (prisma?.toNumber() ?? 0) > 0,
  };
}

/** Decide de dónde sale cada luna; con la misma medida en ambos ojos hacen falta dos. */
function repartir<
  T extends { esfera: number; cilindro: number; soloLaboratorio: boolean },
>(lunas: T[], stock: Map<string, { stockActual: number }>) {
  const usadas = new Map<string, number>();
  return lunas.map((luna): { luna: T; origen: OrigenLuna } => {
    const clave = claveMedida(luna);
    const antes = usadas.get(clave) ?? 0;
    const hay = (stock.get(clave)?.stockActual ?? 0) > antes;
    if (luna.soloLaboratorio || !hay) return { luna, origen: 'LABORATORIO' };
    usadas.set(clave, antes + 1);
    return { luna, origen: 'STOCK' };
  });
}

function describirLuna(
  calidad: string,
  tipoVision: TipoVision,
  uso: 'LEJOS' | 'CERCA',
  luna: LunaPedida,
) {
  return [
    `Luna ${luna.ojo} ${calidad} ${NOMBRE_VISION[tipoVision]}`,
    tipoVision === 'MONOFOCAL' && uso === 'CERCA' && ' de cerca',
    `, ${textoMedida(luna)}`,
    luna.cilindro !== 0 && luna.eje !== null && ` eje ${luna.eje}°`,
    luna.adicion !== null && ` ad +${luna.adicion.toFixed(2)}`,
  ]
    .filter(Boolean)
    .join('');
}

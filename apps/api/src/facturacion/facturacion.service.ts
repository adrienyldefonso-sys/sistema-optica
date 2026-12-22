import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import type { UsuarioSesion } from '../auth/usuario-sesion.js';
import { paginas } from '../comun/paginas.js';
import { Prisma } from '../generated/prisma/client.js';
import type {
  MotivoNotaCredito,
  TipoComprobante,
} from '../generated/prisma/enums.js';
import { PrismaService, type Tx } from '../prisma/prisma.service.js';
import { EmisorSunat } from './emisor-sunat.js';
import { EnviosService } from './envios.service.js';
import {
  type DatosFiscalesDto,
  type EmitirDto,
  type FiltrosComprobantesDto,
  type NotaDto,
  POR_PAGINA,
} from './facturacion.dto.js';
import { armarLineas, type LineaComprobante, separarIgv } from './importes.js';

/** Desde este total una boleta identifica al cliente (regla de SUNAT). */
export const TOPE_SIN_DOCUMENTO = 700;

const DOCUMENTOS = {
  DNI: '1',
  CARNE_EXTRANJERIA: '4',
  PASAPORTE: '7',
} as const;

const NUEVAS_SERIES: Record<TipoComprobante, (n: number) => string> = {
  BOLETA: (n) => `B${String(n).padStart(3, '0')}`,
  FACTURA: (n) => `F${String(n).padStart(3, '0')}`,
  NOTA_CREDITO_BOLETA: (n) => `BC${String(n).padStart(2, '0')}`,
  NOTA_CREDITO_FACTURA: (n) => `FC${String(n).padStart(2, '0')}`,
};

const resumen = {
  id: true,
  ventaId: true,
  modo: true,
  tipo: true,
  serie: true,
  numero: true,
  emitidoEn: true,
  clienteTipo: true,
  clienteNumero: true,
  clienteNombre: true,
  total: true,
  estado: true,
  anulado: true,
  mensaje: true,
} satisfies Prisma.ComprobanteSelect;

const conLineas = {
  lineas: { orderBy: { posicion: 'asc' } },
  paciente: true,
} satisfies Prisma.VentaInclude;
type VentaConLineas = Prisma.VentaGetPayload<{ include: typeof conLineas }>;

export type ComprobanteCompleto = Awaited<
  ReturnType<FacturacionService['obtener']>
>;

@Injectable()
export class FacturacionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emisor: EmisorSunat,
    private readonly envios: EnviosService,
  ) {}

  // Datos de la óptica ----------------------------------------------------------

  async datosFiscales() {
    return {
      modo: this.emisor.modo,
      datos: await this.prisma.datosFiscales.findUnique({
        where: { id: 'unico' },
      }),
    };
  }

  async guardarDatosFiscales(datos: DatosFiscalesDto) {
    await this.prisma.transaccion((tx) =>
      tx.datosFiscales.upsert({
        where: { id: 'unico' },
        create: datos,
        update: datos,
      }),
    );
    return this.datosFiscales();
  }

  // Consultas -------------------------------------------------------------------

  async listar(
    { sedeId }: UsuarioSesion,
    { pagina, estado, buscar }: FiltrosComprobantesDto,
  ) {
    const numero = /^([A-Za-z0-9]{4})-0*(\d{1,8})$/.exec(buscar);
    const where: Prisma.ComprobanteWhereInput = {
      modo: this.emisor.modo,
      venta: { sedeId },
      estado,
      ...(numero
        ? { serie: numero[1].toUpperCase(), numero: Number(numero[2]) }
        : buscar && {
            OR: [
              { clienteNumero: { startsWith: buscar } },
              { clienteNombre: { contains: buscar, mode: 'insensitive' } },
            ],
          }),
    };
    const [total, registros] = await Promise.all([
      this.prisma.comprobante.count({ where }),
      this.prisma.comprobante.findMany({
        where,
        select: resumen,
        orderBy: [{ emitidoEn: 'desc' }, { id: 'asc' }],
        skip: (pagina - 1) * POR_PAGINA,
        take: POR_PAGINA,
      }),
    ]);
    return { total, pagina, paginas: paginas(total, POR_PAGINA), registros };
  }

  async obtener({ sedeId }: UsuarioSesion, id: string) {
    const comprobante = await this.prisma.comprobante.findUniqueOrThrow({
      where: { id, venta: { sedeId } },
      include: {
        venta: {
          select: { numero: true, total: true, devuelto: true, estado: true },
        },
        usuario: { select: { nombre: true } },
        modifica: { select: resumen },
        notas: { select: resumen, orderBy: { emitidoEn: 'asc' } },
      },
    });
    return {
      ...comprobante,
      lineas: comprobante.lineas as LineaComprobante[],
      emisor: comprobante.emisor as DatosFiscalesDto,
      /** Lo devuelto en la venta que ninguna nota de crédito cubre todavía. */
      porAcreditar: this.porAcreditar(
        comprobante,
        comprobante.notas,
        comprobante.venta,
      ),
    };
  }

  /** Lo que falta declarar: ventas sin comprobante y devoluciones sin su nota. */
  async porEmitir({ sedeId }: UsuarioSesion) {
    const { modo } = this.emisor;
    const vigente = Prisma.sql`
      c."ventaId" = v."id" AND c."modo" = ${modo}::"ModoFacturacion"
      AND c."modificaId" IS NULL AND c."estado" <> 'RECHAZADO' AND NOT c."anulado"`;
    const esperado = Prisma.sql`
      CASE v."estado" WHEN 'ANULADA' THEN 0 ELSE v."total" - v."devuelto" END`;
    const [ventas, devoluciones] = await Promise.all([
      this.prisma.$queryRaw<
        {
          id: string;
          numero: number;
          fecha: Date;
          cliente: string | null;
          importe: string;
        }[]
      >`
        SELECT v."id", v."numero", v."fecha",
          nullif(concat_ws(' ', p."nombres", p."apellidos"), '') AS "cliente",
          (v."total" - v."devuelto")::text AS "importe"
        FROM "Venta" v LEFT JOIN "Paciente" p ON p."id" = v."pacienteId"
        WHERE v."sedeId" = ${sedeId} AND v."estado" IN ('PENDIENTE_PAGO', 'PAGADA')
          AND v."total" > v."devuelto"
          AND NOT EXISTS (SELECT 1 FROM "Comprobante" c WHERE ${vigente})
        ORDER BY v."fecha" LIMIT 200`,
      this.prisma.$queryRaw<
        {
          id: string;
          serie: string;
          numero: number;
          cliente: string;
          importe: string;
        }[]
      >`
        SELECT c."id", c."serie", c."numero", c."clienteNombre" AS "cliente",
          (c."total" - n.total - (${esperado}))::text AS "importe"
        FROM "Venta" v JOIN "Comprobante" c ON ${vigente}
        CROSS JOIN LATERAL (
          SELECT coalesce(sum(x."total"), 0) AS total FROM "Comprobante" x
          WHERE x."modificaId" = c."id" AND x."estado" <> 'RECHAZADO'
        ) n
        WHERE v."sedeId" = ${sedeId} AND c."total" - n.total > (${esperado})
        ORDER BY c."emitidoEn" LIMIT 200`,
    ]);
    return { ventas, devoluciones };
  }

  /** Lo que llevará el comprobante de una venta, para revisarlo antes de emitir. */
  async preparar({ sedeId }: UsuarioSesion, ventaId: string) {
    const venta = await this.prisma.venta.findUniqueOrThrow({
      where: { id: ventaId, sedeId },
      include: conLineas,
    });
    const [emitido, { modo, datos }] = await Promise.all([
      this.vigente(this.prisma, ventaId),
      this.datosFiscales(),
    ]);
    const { paciente } = venta;
    const total = venta.total.minus(venta.devuelto);
    return {
      modo,
      faltanDatosFiscales: datos === null,
      comprobanteId: emitido?.id ?? null,
      venta: { id: venta.id, numero: venta.numero, estado: venta.estado },
      cliente: paciente && {
        documento: DOCUMENTOS[paciente.tipoDocumento],
        numero: paciente.numeroDocumento,
        nombre: `${paciente.nombres} ${paciente.apellidos}`,
      },
      exigeDocumento: total.gt(TOPE_SIN_DOCUMENTO),
      lineas: this.lineasDe(venta),
      total: total.toFixed(2),
      ...this.textosIgv(total),
    };
  }

  // Emisión ---------------------------------------------------------------------

  async emitir(usuario: UsuarioSesion, { tipo, ventaId, cliente }: EmitirDto) {
    const { id } = await this.prisma.transaccion(async (tx) => {
      await tx.$queryRaw`
        SELECT 1 FROM "Venta" WHERE "id" = ${ventaId} FOR UPDATE`;
      const venta = await tx.venta.findUniqueOrThrow({
        where: { id: ventaId, sedeId: usuario.sedeId },
        include: conLineas,
      });
      if (venta.estado === 'COTIZACION' || venta.estado === 'ANULADA') {
        throw new ConflictException(
          'Solo se emite el comprobante de una venta confirmada',
        );
      }
      if (await this.vigente(tx, ventaId)) {
        throw new ConflictException('Esta venta ya tiene su comprobante');
      }
      const total = venta.total.minus(venta.devuelto);
      if (total.lte(0)) {
        throw new BadRequestException('La venta no tiene importe por declarar');
      }
      const sinDocumento = 'documento' in cliente && cliente.documento === '0';
      if (sinDocumento && total.gt(TOPE_SIN_DOCUMENTO)) {
        throw new BadRequestException(
          `Una boleta de más de S/ ${TOPE_SIN_DOCUMENTO} debe llevar el documento y el nombre del cliente`,
        );
      }
      return this.crear(tx, usuario, {
        ventaId,
        tipo,
        ...datosDelCliente(cliente),
        lineas: this.lineasDe(venta),
        total,
      });
    });
    await this.envios.enviar(id);
    return this.obtener(usuario, id);
  }

  async emitirNota(usuario: UsuarioSesion, id: string, { anular }: NotaDto) {
    const nota = await this.prisma.transaccion(async (tx) => {
      const { ventaId } = await tx.comprobante.findUniqueOrThrow({
        where: { id, venta: { sedeId: usuario.sedeId } },
        select: { ventaId: true },
      });
      await tx.$queryRaw`
        SELECT 1 FROM "Venta" WHERE "id" = ${ventaId} FOR UPDATE`;
      const original = await tx.comprobante.findUniqueOrThrow({
        where: { id },
        include: {
          notas: true,
          venta: {
            include: {
              devoluciones: {
                where: { tipo: 'DEVOLUCION' },
                include: { lineas: { include: { linea: true } } },
                orderBy: { fecha: 'asc' },
              },
            },
          },
        },
      });
      if (original.modificaId) {
        throw new BadRequestException(
          'Una nota de crédito no se corrige con otra',
        );
      }
      if (original.estado !== 'ACEPTADO') {
        throw new ConflictException(
          'Primero SUNAT debe aceptar el comprobante original',
        );
      }
      const { venta, notas } = original;
      const queda = this.sinAcreditar(original, notas);
      const total = anular ? queda : this.porAcreditar(original, notas, venta);
      if (total.lte(0)) {
        throw new ConflictException(
          'No hay nada por acreditar: registra primero la devolución en la venta',
        );
      }

      const completa = total.eq(original.total);
      const esFactura = original.tipo === 'FACTURA';
      const motivo: MotivoNotaCredito =
        venta.estado === 'ANULADA'
          ? 'ANULACION'
          : anular
            ? esFactura
              ? 'ERROR_EN_RUC'
              : 'ANULACION'
            : completa
              ? 'DEVOLUCION_TOTAL'
              : 'DEVOLUCION_PARCIAL';
      const devueltos = venta.devoluciones
        .filter((d) => d.fecha > original.emitidoEn)
        .flatMap((d) => d.lineas)
        .map((l) => `${l.cantidad} ${l.linea.descripcion}`);
      const lineas = completa
        ? (original.lineas as LineaComprobante[])
        : armarLineas(
            [
              {
                descripcion:
                  !anular && devueltos.length > 0
                    ? `Devolución: ${devueltos.join(', ')}`.slice(0, 500)
                    : `Saldo del comprobante ${original.serie}-${original.numero}`,
                cantidad: 1,
                importe: total,
              },
            ],
            total,
          );
      return this.crear(tx, usuario, {
        ventaId,
        tipo: esFactura ? 'NOTA_CREDITO_FACTURA' : 'NOTA_CREDITO_BOLETA',
        clienteTipo: original.clienteTipo,
        clienteNumero: original.clienteNumero,
        clienteNombre: original.clienteNombre,
        clienteDireccion: original.clienteDireccion,
        lineas,
        total,
        modificaId: id,
        motivo,
      });
    });
    await this.envios.enviar(nota.id);
    return this.obtener(usuario, nota.id);
  }

  async reintentar(usuario: UsuarioSesion, id: string) {
    const { estado } = await this.obtener(usuario, id);
    if (estado !== 'PENDIENTE') {
      throw new ConflictException('SUNAT ya respondió por este comprobante');
    }
    await this.envios.enviar(id);
    return this.obtener(usuario, id);
  }

  private async crear(tx: Tx, usuario: UsuarioSesion, datos: DatosComprobante) {
    const { modo } = this.emisor;
    const emisor = await tx.datosFiscales.findUnique({
      where: { id: 'unico' },
    });
    if (!emisor) {
      throw new BadRequestException(
        'Faltan los datos fiscales de la óptica: los registra el administrador en Facturación',
      );
    }
    const { id: _, ...delEmisor } = emisor;
    const numeracion = await this.siguiente(tx, usuario.sedeId, datos.tipo);
    return tx.comprobante.create({
      data: {
        ...datos,
        ...separarIgv(datos.total),
        ...numeracion,
        modo,
        usuarioId: usuario.id,
        emisor: delEmisor,
      },
      select: { id: true },
    });
  }

  /** Siguiente número de la serie de la sede. La fila queda bloqueada: no hay repetidos ni saltos. */
  private async siguiente(tx: Tx, sedeId: string, tipo: TipoComprobante) {
    const { modo } = this.emisor;
    const clave = { sedeId_modo_tipo: { sedeId, modo, tipo } };
    if (!(await tx.serieComprobante.findUnique({ where: clave }))) {
      // Dos sedes que estrenan su serie a la vez no pueden tomar la misma.
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext('serie-comprobante'))::text`;
      const usadas = await tx.serieComprobante.count({ where: { modo, tipo } });
      await tx.serieComprobante.createMany({
        data: [{ sedeId, modo, tipo, serie: NUEVAS_SERIES[tipo](usadas + 1) }],
        skipDuplicates: true,
      });
    }
    const { serie, ultimo } = await tx.serieComprobante.update({
      where: clave,
      data: { ultimo: { increment: 1 } },
    });
    return { serie, numero: ultimo };
  }

  private vigente(tx: Tx, ventaId: string) {
    return tx.comprobante.findFirst({
      where: {
        ventaId,
        modo: this.emisor.modo,
        modificaId: null,
        anulado: false,
        estado: { not: 'RECHAZADO' },
      },
      select: { id: true },
    });
  }

  /** Lo que sigue con el cliente, con su parte del descuento de la venta. */
  private lineasDe({ lineas, total, devuelto }: VentaConLineas) {
    return armarLineas(
      lineas
        .filter((l) => l.cantidad > l.devueltas)
        .map((l) => ({
          descripcion: l.descripcion,
          cantidad: l.cantidad - l.devueltas,
          importe: l.precioUnitario.times(l.cantidad - l.devueltas),
        })),
      total.minus(devuelto),
    );
  }

  private textosIgv(total: Prisma.Decimal) {
    const { gravada, igv } = separarIgv(total);
    return { gravada: gravada.toFixed(2), igv: igv.toFixed(2) };
  }

  /** Lo que queda del comprobante después de sus notas, aun las que esperan respuesta. */
  private sinAcreditar(
    { total }: { total: Prisma.Decimal },
    notas: { total: Prisma.Decimal; estado: string }[],
  ) {
    return notas
      .filter((n) => n.estado !== 'RECHAZADO')
      .reduce((resto, n) => resto.minus(n.total), total);
  }

  private porAcreditar(
    comprobante: { total: Prisma.Decimal; modificaId: string | null },
    notas: { total: Prisma.Decimal; estado: string }[],
    venta: { total: Prisma.Decimal; devuelto: Prisma.Decimal; estado: string },
  ) {
    const cero = new Prisma.Decimal(0);
    if (comprobante.modificaId) return cero;
    const debe =
      venta.estado === 'ANULADA' ? cero : venta.total.minus(venta.devuelto);
    return Prisma.Decimal.max(
      cero,
      this.sinAcreditar(comprobante, notas).minus(debe),
    );
  }
}

function datosDelCliente(cliente: EmitirDto['cliente']) {
  if ('direccion' in cliente) {
    return {
      clienteTipo: '6',
      clienteNumero: cliente.numero,
      clienteNombre: cliente.nombre,
      clienteDireccion: cliente.direccion,
    };
  }
  if (cliente.documento === '0') {
    return {
      clienteTipo: '0',
      clienteNumero: '00000000',
      clienteNombre: 'Clientes varios',
    };
  }
  return {
    clienteTipo: cliente.documento,
    clienteNumero: cliente.numero,
    clienteNombre: cliente.nombre,
  };
}

type DatosComprobante = {
  ventaId: string;
  tipo: TipoComprobante;
  clienteTipo: string;
  clienteNumero: string;
  clienteNombre: string;
  clienteDireccion?: string | null;
  lineas: LineaComprobante[];
  total: Prisma.Decimal;
  modificaId?: string;
  motivo?: MotivoNotaCredito;
};

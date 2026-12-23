import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configurarApp } from './comun/configurar-app.js';
import { hoyEnLima } from './comun/fechas.js';
import { PrismaService } from './prisma/prisma.service.js';

/**
 * Llena un sistema recién instalado con datos ficticios, para probarlo. Todo
 * pasa por la API, con las mismas reglas que las pantallas. Las cuentas que
 * crea usan la contraseña de ADMIN_PASSWORD. No es para la óptica en marcha:
 * si ya hay pacientes, no hace nada.
 */
interface Id {
  id: string;
}
interface VentaCreada extends Id {
  ordenes: Id[];
}

const app = await NestFactory.create(AppModule, { logger: ['error', 'warn'] });
configurarApp(app);

try {
  if (await app.get(PrismaService).paciente.count()) {
    throw new Error(
      'Ya hay pacientes: los datos de prueba van en una base nueva.',
    );
  }
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
  if (!email || !password) {
    throw new Error('Faltan ADMIN_EMAIL y ADMIN_PASSWORD, los de la semilla.');
  }
  await app.listen(0, '127.0.0.1');
  const { port } = app.getHttpServer().address() as AddressInfo;
  await cargar(`http://127.0.0.1:${port}/api`, email, password);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await app.close();
}

type Api = <T = Id>(
  metodo: string,
  ruta: string,
  cuerpo?: object,
) => Promise<T>;

async function entrar(url: string, email: string, password: string) {
  const pedir =
    (token?: string): Api =>
    async <T>(method: string, ruta: string, cuerpo?: object) => {
      const respuesta = await fetch(`${url}${ruta}`, {
        method,
        headers: {
          'content-type': 'application/json',
          ...(token && { authorization: `Bearer ${token}` }),
        },
        body: cuerpo && JSON.stringify(cuerpo),
      });
      const texto = await respuesta.text();
      if (!respuesta.ok) throw new Error(`${method} ${ruta}: ${texto}`);
      return (texto ? JSON.parse(texto) : null) as T;
    };
  const { accessToken } = await pedir()<{ accessToken: string }>(
    'POST',
    '/auth/login',
    { email, password },
  );
  return pedir(accessToken);
}

function masDias(dias: number) {
  const fecha = new Date(`${hoyEnLima()}T00:00:00Z`);
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

async function cargar(url: string, email: string, password: string) {
  const admin = await entrar(url, email, password);

  // Personal ------------------------------------------------------------------
  const [sede] = await admin<Id[]>('GET', '/sedes');
  const cuentas = {
    VENDEDOR: ['Valeria Rojas', 'vendedor@aresvision.pe'],
    OPTOMETRISTA: ['Óscar Medina', 'optometrista@aresvision.pe'],
  } as const;
  // Quien estrena cuenta debe cambiar la contraseña que le dieron.
  const estrenar = async (rol: keyof typeof cuentas) => {
    const [nombre, correo] = cuentas[rol];
    const temporal = randomUUID();
    await admin('POST', '/usuarios', {
      nombre,
      email: correo,
      password: temporal,
      rol,
      sedeId: sede.id,
    });
    const cuenta = await entrar(url, correo, temporal);
    await cuenta('POST', '/auth/cambiar-password', {
      actual: temporal,
      nueva: password,
    });
    return entrar(url, correo, password);
  };
  const vendedor = await estrenar('VENDEDOR');
  const optometrista = await estrenar('OPTOMETRISTA');

  // Inventario ---------------------------------------------------------------
  const lunasProveedor = await admin('POST', '/proveedores', {
    ruc: '20999000011',
    razonSocial: 'Lunas de Prueba S.A.C.',
    tipo: 'DISTRIBUIDOR',
  });
  const monturasProveedor = await admin('POST', '/proveedores', {
    ruc: '20999000020',
    razonSocial: 'Monturas de Prueba S.A.C.',
    tipo: 'DISTRIBUIDOR',
  });
  const laboratorio = await admin('POST', '/proveedores', {
    ruc: '20999000038',
    razonSocial: 'Laboratorio de Prueba S.A.C.',
    tipo: 'LABORATORIO',
  });

  const calidades = await admin<(Id & { nombre: string })[]>(
    'GET',
    '/inventario/calidades',
  );
  for (const [i, { id: calidadId }] of calidades.entries()) {
    const costoUnitario = 14 + i * 8;
    const lineas = [];
    for (let esfera = -4; esfera <= 3; esfera += 0.25) {
      for (let cilindro = -2; cilindro <= 0; cilindro += 0.25) {
        const cantidad = 6 - Math.round(Math.abs(esfera) + Math.abs(cilindro));
        if (cantidad > 0) {
          lineas.push({ esfera, cilindro, cantidad, costoUnitario });
        }
      }
    }
    await admin('POST', '/inventario/ingresos', {
      calidadId,
      tipoVision: 'MONOFOCAL',
      proveedorId: lunasProveedor.id,
      documento: `F001-${1200 + i}`,
      lineas,
    });
    await admin('POST', '/inventario/minimos', {
      calidadId,
      tipoVision: 'MONOFOCAL',
      esferaDesde: -2,
      esferaHasta: 0,
      cilindroDesde: -1,
      cilindroHasta: 0,
      stockMinimo: 2,
    });
    const precios = [
      ['MONOFOCAL', 2, 2, 45],
      ['MONOFOCAL', 6, 4, 70],
      ['BIFOCAL', 6, 4, 110],
      ['PROGRESIVO', 6, 4, 190],
    ] as const;
    for (const [tipoVision, esferaHasta, cilindroHasta, base] of precios) {
      await admin('POST', '/precios/lunas', {
        calidadId,
        tipoVision,
        esferaHasta,
        cilindroHasta,
        precio: base + i * 25,
      });
    }
  }

  const articulo = async (
    datos: object,
    ingreso: { cantidad: number; costoUnitario: number; lote?: object },
  ) => {
    const { id } = await admin('POST', '/articulos', {
      stockMinimo: 2,
      ...datos,
    });
    await admin('POST', `/articulos/${id}/ingresos`, {
      proveedorId: monturasProveedor.id,
      documento: 'F002-450',
      ...ingreso,
    });
    return id;
  };
  const metal = await articulo(
    {
      tipo: 'MONTURA',
      marca: 'Andina',
      modelo: 'AN-101',
      color: 'Negro',
      material: 'Metal',
      talla: '52-18-140',
      precio: 120,
    },
    { cantidad: 6, costoUnitario: 45 },
  );
  const acetato = await articulo(
    {
      tipo: 'MONTURA',
      marca: 'Pacífico',
      modelo: 'PC-220',
      color: 'Carey',
      material: 'Acetato',
      talla: '54-17-145',
      precio: 180,
    },
    { cantidad: 4, costoUnitario: 70 },
  );
  await articulo(
    {
      tipo: 'MONTURA',
      marca: 'Chasqui Kids',
      modelo: 'CK-08',
      color: 'Azul',
      material: 'TR90',
      talla: '46-16-125',
      precio: 95,
    },
    { cantidad: 2, costoUnitario: 32 },
  );
  const estuche = await articulo(
    {
      tipo: 'ACCESORIO',
      marca: 'Ares Vision',
      modelo: 'Estuche rígido',
      precio: 15,
      stockMinimo: 10,
    },
    { cantidad: 40, costoUnitario: 4 },
  );
  const liquido = await articulo(
    {
      tipo: 'ACCESORIO',
      marca: 'Ares Vision',
      modelo: 'Líquido limpiador 60 ml',
      precio: 12,
      stockMinimo: 10,
    },
    { cantidad: 25, costoUnitario: 3.5 },
  );
  await articulo(
    {
      tipo: 'LENTE_CONTACTO',
      marca: 'Visión Clara',
      modelo: 'Mensual (caja de 6)',
      graduacion: '-2.00 BC 8.6 DIA 14.2',
      precio: 160,
      porLote: true,
    },
    {
      cantidad: 5,
      costoUnitario: 90,
      lote: { codigo: 'VC-2208', vence: masDias(45) },
    },
  );
  const { servicios } = await admin<{ servicios: Id[] }>('GET', '/precios');
  if (servicios.length === 0) {
    await admin('POST', '/precios/servicios', {
      nombre: 'Examen visual',
      precio: 30,
    });
    await admin('POST', '/precios/servicios', {
      nombre: 'Ajuste y limpieza de montura',
      precio: 10,
    });
  }

  // Pacientes y recetas --------------------------------------------------------
  const paciente = (
    numeroDocumento: string,
    nombres: string,
    apellidos: string,
    fechaNacimiento: string,
    mas: object = {},
  ) =>
    vendedor('POST', '/pacientes', {
      numeroDocumento,
      nombres,
      apellidos,
      fechaNacimiento,
      telefono: '999000111',
      consentimiento: true,
      ...mas,
    });
  const receta = (pacienteId: string, datos: object) =>
    optometrista('POST', `/pacientes/${pacienteId}/recetas`, {
      tipoVision: 'MONOFOCAL',
      dipLejos: 62,
      ...datos,
    });

  const lucia = await paciente(
    '70000001',
    'Lucía',
    'Quispe Huamán',
    '1994-03-12',
  );
  const jorge = await paciente(
    '70000002',
    'Jorge',
    'Salazar Peña',
    '1968-09-30',
  );
  const rosa = await paciente('70000003', 'Rosa', 'Chávez Ríos', '1985-11-05');
  const mateo = await paciente(
    '70000004',
    'Mateo',
    'Flores Díaz',
    '2016-06-21',
    {
      apoderado: {
        numeroDocumento: '70000005',
        nombres: 'Carmen',
        apellidos: 'Díaz Soto',
        telefono: '999000222',
        parentesco: 'MADRE',
      },
    },
  );
  await paciente('70000006', 'Pedro', 'Ramos Luna', '1979-01-17');

  const deLucia = await receta(lucia.id, {
    od: { esfera: -1.5, cilindro: -0.5, eje: 90 },
    oi: { esfera: -2, cilindro: 0 },
  });
  const deJorge = await receta(jorge.id, {
    od: { esfera: 1, cilindro: -0.5, eje: 80, adicion: 2 },
    oi: { esfera: 1.25, cilindro: -0.75, eje: 100, adicion: 2 },
    tipoVision: 'PROGRESIVO',
    dipCerca: 59,
    alturaMontaje: 18,
  });
  const deRosa = await receta(rosa.id, {
    od: { esfera: 0.5, cilindro: 0 },
    oi: { esfera: 0.5, cilindro: -0.5, eje: 175 },
  });
  await receta(mateo.id, {
    od: { esfera: -1, cilindro: -1, eje: 10 },
    oi: { esfera: -1, cilindro: -0.5, eje: 170 },
    dipLejos: 54,
  });

  // Un día de trabajo ----------------------------------------------------------
  await vendedor('POST', '/caja/abrir', { montoInicial: 150 });
  const vender = async (venta: object, confirmacion: object) => {
    const { id } = await vendedor('POST', '/ventas', venta);
    return vendedor<VentaCreada>(
      'POST',
      `/ventas/${id}/confirmar`,
      confirmacion,
    );
  };
  const avanzar = async (
    { ordenes: [orden] }: VentaCreada,
    estados: string[],
  ) => {
    for (const estado of estados) {
      await vendedor('POST', `/ordenes/${orden.id}/estado`, { estado });
    }
  };
  const calidad = (i: number) => calidades[i % calidades.length].id;
  const lunas = (calidadId: string, tipoVision = 'MONOFOCAL') => ({
    calidadId,
    tipoVision,
    ojos: ['OD', 'OI'],
  });

  const lista = await vender(
    {
      recetaId: deLucia.id,
      lunas: lunas(calidad(0)),
      articulos: [
        { articuloId: metal, cantidad: 1 },
        { articuloId: estuche, cantidad: 1 },
      ],
    },
    {
      pagos: [{ metodo: 'EFECTIVO', monto: 100 }],
      orden: { fechaPrometida: masDias(1) },
    },
  );
  await avanzar(lista, ['EN_MONTAJE', 'CONTROL_CALIDAD', 'LISTA']);

  const progresivo = await vender(
    {
      recetaId: deJorge.id,
      lunas: lunas(calidad(1), 'PROGRESIVO'),
      articulos: [{ articuloId: acetato, cantidad: 1 }],
    },
    {
      pagos: [
        { metodo: 'YAPE', monto: 200, referencia: '00451233' },
        { metodo: 'EFECTIVO', monto: 50 },
      ],
      orden: { fechaPrometida: masDias(6), laboratorioId: laboratorio.id },
      laboratorio: ['OD', 'OI'],
    },
  );
  await avanzar(progresivo, ['EN_LABORATORIO']);

  await vendedor('POST', '/ventas', {
    recetaId: deRosa.id,
    lunas: lunas(calidad(2)),
    articulos: [{ articuloId: metal, cantidad: 1 }],
  });
  await vender(
    { articulos: [{ articuloId: liquido, cantidad: 2 }] },
    { pagos: [{ metodo: 'EFECTIVO', monto: 24 }] },
  );
  await vendedor('POST', '/caja/movimientos', {
    tipo: 'EGRESO',
    monto: 18,
    concepto: 'Movilidad al laboratorio',
  });

  // Compras, web y facturación --------------------------------------------------
  const compra = await admin('POST', '/compras', {
    proveedorId: lunasProveedor.id,
    fechaEsperada: masDias(3),
  });
  await admin('PUT', `/compras/${compra.id}/lunas`, {
    calidadId: calidad(0),
    tipoVision: 'MONOFOCAL',
    lineas: [-3, -3.5, -4].map((esfera) => ({
      esfera,
      cilindro: -1,
      cantidad: 6,
      costoUnitario: 14,
    })),
  });
  await admin('POST', `/compras/${compra.id}/pedir`);
  // Sin teléfono ni WhatsApp: la web mandaría las citas a un número ajeno.
  await admin('PUT', '/web/configuracion', {
    horario: 'Lunes a sábado, de 9 a. m. a 7 p. m.',
    marcas: ['Angelina Bondone', 'Carlos Rossi', 'Carmen Alfaro', 'Fioralba'],
    duracionCita: 30,
    mostrarPrecios: false,
  });
  await admin('PUT', '/comprobantes/datos-fiscales', {
    ruc: '20999000054',
    razonSocial: 'Óptica de Prueba S.A.C.',
    nombreComercial: 'Ares Vision',
    direccion: 'Av. San Martín',
    ubigeo: '150132',
  });

  // Citas y avisos -------------------------------------------------------------
  const { id: optometristaId } = await optometrista('GET', '/auth/yo');
  await optometrista('PUT', `/agenda/horarios/${optometristaId}`, {
    tramos: [1, 2, 3, 4, 5, 6].flatMap((diaSemana) => [
      { diaSemana, desde: 9 * 60, hasta: 13 * 60 },
      { diaSemana, desde: 15 * 60, hasta: 19 * 60 },
    ]),
  });
  // Las primeras horas libres desde hoy: el domingo no se atiende.
  const libres: string[] = [];
  for (let i = 0; libres.length < 2; i++) {
    const agenda = await vendedor<{
      optometristas: { id: string; libres: string[] }[];
    }>('GET', `/agenda?dia=${masDias(i)}`);
    libres.push(
      ...(agenda.optometristas.find((o) => o.id === optometristaId)?.libres ??
        []),
    );
  }
  await vendedor('POST', '/citas', {
    optometristaId,
    pacienteId: rosa.id,
    nombre: 'Rosa Chávez Ríos',
    telefono: '999000111',
    motivo: 'Control de la vista',
    inicio: libres[0],
    duracion: 30,
  });
  await vendedor('POST', '/citas', {
    optometristaId,
    nombre: 'Diana Paredes',
    telefono: '999000333',
    motivo: 'Medirse la vista',
    notas: 'Escribió por WhatsApp.',
    inicio: libres[1],
    duracion: 30,
  });
  // Arma los avisos en modo de prueba: no envía nada.
  await admin('POST', '/recordatorios/procesar');

  console.log(
    [
      'Datos de prueba listos. Todas las cuentas usan la contraseña de ADMIN_PASSWORD:',
      `  Administrador: ${email}`,
      `  Vendedor:      ${cuentas.VENDEDOR[1]}`,
      `  Optometrista:  ${cuentas.OPTOMETRISTA[1]}`,
    ].join('\n'),
  );
}

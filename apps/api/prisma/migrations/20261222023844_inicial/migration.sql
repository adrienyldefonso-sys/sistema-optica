-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('ADMINISTRADOR', 'OPTOMETRISTA', 'VENDEDOR', 'TECNICO');

-- CreateEnum
CREATE TYPE "AccionAuditoria" AS ENUM ('CREAR', 'ACTUALIZAR', 'ELIMINAR', 'INICIO_SESION', 'INICIO_FALLIDO', 'BLOQUEO', 'DESBLOQUEO', 'CIERRE_SESION');

-- CreateEnum
CREATE TYPE "TipoVision" AS ENUM ('MONOFOCAL', 'BIFOCAL', 'PROGRESIVO', 'OCUPACIONAL');

-- CreateEnum
CREATE TYPE "TipoMovimiento" AS ENUM ('INGRESO', 'VENTA', 'MERMA', 'AJUSTE', 'DEVOLUCION');

-- CreateEnum
CREATE TYPE "EstadoOrden" AS ENUM ('REGISTRADA', 'EN_LABORATORIO', 'EN_MONTAJE', 'CONTROL_CALIDAD', 'LISTA', 'ENTREGADA');

-- CreateEnum
CREATE TYPE "EstadoVenta" AS ENUM ('COTIZACION', 'PENDIENTE_PAGO', 'PAGADA', 'ANULADA');

-- CreateEnum
CREATE TYPE "MetodoPago" AS ENUM ('EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'YAPE', 'PLIN');

-- CreateEnum
CREATE TYPE "TipoProveedor" AS ENUM ('LABORATORIO', 'DISTRIBUIDOR');

-- CreateTable
CREATE TABLE "Sede" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "direccion" TEXT,
    "activa" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Sede_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "rol" "Rol" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "sedeId" TEXT NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "debeCambiarPassword" BOOLEAN NOT NULL DEFAULT false,
    "intentosFallidos" INTEGER NOT NULL DEFAULT 0,
    "bloqueadoHasta" TIMESTAMP(3),
    "ultimoAcceso" TIMESTAMP(3),

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RefreshToken" (
    "id" TEXT NOT NULL,
    "familiaId" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL,
    "expiraEn" TIMESTAMP(3) NOT NULL,
    "familiaExpiraEn" TIMESTAMP(3) NOT NULL,
    "usadoEn" TIMESTAMP(3),
    "claims" JSONB,

    CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SesionRevocada" (
    "familiaId" TEXT NOT NULL,
    "revocadaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SesionRevocada_pkey" PRIMARY KEY ("familiaId")
);

-- CreateTable
CREATE TABLE "Auditoria" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuarioId" TEXT,
    "accion" "AccionAuditoria" NOT NULL,
    "entidad" TEXT NOT NULL,
    "entidadId" TEXT,
    "antes" JSONB,
    "despues" JSONB,

    CONSTRAINT "Auditoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Paciente" (
    "id" TEXT NOT NULL,
    "dni" TEXT NOT NULL,
    "nombres" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "fechaNacimiento" DATE,
    "telefono" TEXT,
    "email" TEXT,
    "direccion" TEXT,
    "ocupacion" TEXT,
    "antecedentes" JSONB,
    "consentimientoDatos" BOOLEAN NOT NULL DEFAULT false,
    "apoderadoId" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Paciente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Consulta" (
    "id" TEXT NOT NULL,
    "pacienteId" TEXT NOT NULL,
    "optometristaId" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "motivo" TEXT NOT NULL,
    "agudezaVisual" JSONB,
    "diagnostico" TEXT,

    CONSTRAINT "Consulta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Receta" (
    "id" TEXT NOT NULL,
    "pacienteId" TEXT NOT NULL,
    "consultaId" TEXT,
    "externa" BOOLEAN NOT NULL DEFAULT false,
    "odEsfera" DECIMAL(5,2) NOT NULL,
    "odCilindro" DECIMAL(5,2) NOT NULL,
    "odEje" INTEGER,
    "oiEsfera" DECIMAL(5,2) NOT NULL,
    "oiCilindro" DECIMAL(5,2) NOT NULL,
    "oiEje" INTEGER,
    "adicion" DECIMAL(4,2),
    "prisma" JSONB,
    "dipLejos" DECIMAL(4,1),
    "dipCerca" DECIMAL(4,1),
    "alturaMontaje" DECIMAL(4,1),
    "tipoVision" "TipoVision" NOT NULL,
    "vence" DATE,
    "creadaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Receta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CalidadLuna" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "material" TEXT,
    "indice" DECIMAL(4,2),
    "tratamientos" TEXT[],
    "activa" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "CalidadLuna_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LunaVariante" (
    "id" TEXT NOT NULL,
    "calidadId" TEXT NOT NULL,
    "sedeId" TEXT NOT NULL,
    "tipoVision" "TipoVision" NOT NULL,
    "esfera" DECIMAL(5,2) NOT NULL,
    "cilindro" DECIMAL(5,2) NOT NULL,
    "stockActual" INTEGER NOT NULL DEFAULT 0,
    "stockMinimo" INTEGER NOT NULL DEFAULT 0,
    "costoPromedio" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "precioVenta" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "LunaVariante_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MovimientoInventario" (
    "id" TEXT NOT NULL,
    "lunaVarianteId" TEXT,
    "monturaId" TEXT,
    "tipo" "TipoMovimiento" NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "costoUnitario" DECIMAL(10,2),
    "saldo" INTEGER NOT NULL,
    "motivo" TEXT,
    "documento" TEXT,
    "usuarioId" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MovimientoInventario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Montura" (
    "id" TEXT NOT NULL,
    "marca" TEXT NOT NULL,
    "modelo" TEXT NOT NULL,
    "color" TEXT,
    "material" TEXT,
    "talla" TEXT,
    "codigoBarras" TEXT,
    "stock" INTEGER NOT NULL DEFAULT 0,
    "costo" DECIMAL(10,2) NOT NULL,
    "precio" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "Montura_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Venta" (
    "id" TEXT NOT NULL,
    "pacienteId" TEXT,
    "vendedorId" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "total" DECIMAL(10,2) NOT NULL,
    "descuento" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "pagado" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "saldo" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "estado" "EstadoVenta" NOT NULL DEFAULT 'COTIZACION',
    "comprobante" TEXT,
    "detalles" JSONB NOT NULL,

    CONSTRAINT "Venta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Caja" (
    "id" TEXT NOT NULL,
    "sedeId" TEXT NOT NULL,
    "abiertaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cerradaEn" TIMESTAMP(3),
    "montoInicial" DECIMAL(10,2) NOT NULL,
    "montoArqueo" DECIMAL(10,2),

    CONSTRAINT "Caja_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pago" (
    "id" TEXT NOT NULL,
    "ventaId" TEXT NOT NULL,
    "cajaId" TEXT NOT NULL,
    "metodo" "MetodoPago" NOT NULL,
    "monto" DECIMAL(10,2) NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Pago_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Proveedor" (
    "id" TEXT NOT NULL,
    "ruc" TEXT NOT NULL,
    "razonSocial" TEXT NOT NULL,
    "tipo" "TipoProveedor" NOT NULL,
    "contacto" TEXT,

    CONSTRAINT "Proveedor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrdenTrabajo" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "ventaId" TEXT NOT NULL,
    "recetaId" TEXT NOT NULL,
    "laboratorioId" TEXT,
    "estado" "EstadoOrden" NOT NULL DEFAULT 'REGISTRADA',
    "fechaPrometida" TIMESTAMP(3) NOT NULL,
    "fechaEntrega" TIMESTAMP(3),
    "observaciones" TEXT,

    CONSTRAINT "OrdenTrabajo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE INDEX "RefreshToken_usuarioId_idx" ON "RefreshToken"("usuarioId");

-- CreateIndex
CREATE INDEX "RefreshToken_familiaExpiraEn_idx" ON "RefreshToken"("familiaExpiraEn");

-- CreateIndex
CREATE INDEX "Auditoria_fecha_idx" ON "Auditoria"("fecha");

-- CreateIndex
CREATE INDEX "Auditoria_usuarioId_fecha_idx" ON "Auditoria"("usuarioId", "fecha");

-- CreateIndex
CREATE INDEX "Auditoria_entidad_entidadId_fecha_idx" ON "Auditoria"("entidad", "entidadId", "fecha");

-- CreateIndex
CREATE UNIQUE INDEX "Paciente_dni_key" ON "Paciente"("dni");

-- CreateIndex
CREATE INDEX "Paciente_apellidos_nombres_idx" ON "Paciente"("apellidos", "nombres");

-- CreateIndex
CREATE INDEX "Paciente_telefono_idx" ON "Paciente"("telefono");

-- CreateIndex
CREATE UNIQUE INDEX "Receta_consultaId_key" ON "Receta"("consultaId");

-- CreateIndex
CREATE UNIQUE INDEX "CalidadLuna_nombre_key" ON "CalidadLuna"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "LunaVariante_sedeId_calidadId_tipoVision_esfera_cilindro_key" ON "LunaVariante"("sedeId", "calidadId", "tipoVision", "esfera", "cilindro");

-- CreateIndex
CREATE INDEX "MovimientoInventario_lunaVarianteId_fecha_idx" ON "MovimientoInventario"("lunaVarianteId", "fecha");

-- CreateIndex
CREATE INDEX "MovimientoInventario_monturaId_fecha_idx" ON "MovimientoInventario"("monturaId", "fecha");

-- CreateIndex
CREATE UNIQUE INDEX "Montura_codigoBarras_key" ON "Montura"("codigoBarras");

-- CreateIndex
CREATE UNIQUE INDEX "Proveedor_ruc_key" ON "Proveedor"("ruc");

-- CreateIndex
CREATE UNIQUE INDEX "OrdenTrabajo_codigo_key" ON "OrdenTrabajo"("codigo");

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_sedeId_fkey" FOREIGN KEY ("sedeId") REFERENCES "Sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Auditoria" ADD CONSTRAINT "Auditoria_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Paciente" ADD CONSTRAINT "Paciente_apoderadoId_fkey" FOREIGN KEY ("apoderadoId") REFERENCES "Paciente"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Consulta" ADD CONSTRAINT "Consulta_pacienteId_fkey" FOREIGN KEY ("pacienteId") REFERENCES "Paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Consulta" ADD CONSTRAINT "Consulta_optometristaId_fkey" FOREIGN KEY ("optometristaId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Receta" ADD CONSTRAINT "Receta_pacienteId_fkey" FOREIGN KEY ("pacienteId") REFERENCES "Paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Receta" ADD CONSTRAINT "Receta_consultaId_fkey" FOREIGN KEY ("consultaId") REFERENCES "Consulta"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LunaVariante" ADD CONSTRAINT "LunaVariante_calidadId_fkey" FOREIGN KEY ("calidadId") REFERENCES "CalidadLuna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LunaVariante" ADD CONSTRAINT "LunaVariante_sedeId_fkey" FOREIGN KEY ("sedeId") REFERENCES "Sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimientoInventario" ADD CONSTRAINT "MovimientoInventario_lunaVarianteId_fkey" FOREIGN KEY ("lunaVarianteId") REFERENCES "LunaVariante"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimientoInventario" ADD CONSTRAINT "MovimientoInventario_monturaId_fkey" FOREIGN KEY ("monturaId") REFERENCES "Montura"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimientoInventario" ADD CONSTRAINT "MovimientoInventario_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Venta" ADD CONSTRAINT "Venta_pacienteId_fkey" FOREIGN KEY ("pacienteId") REFERENCES "Paciente"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Venta" ADD CONSTRAINT "Venta_vendedorId_fkey" FOREIGN KEY ("vendedorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Caja" ADD CONSTRAINT "Caja_sedeId_fkey" FOREIGN KEY ("sedeId") REFERENCES "Sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pago" ADD CONSTRAINT "Pago_ventaId_fkey" FOREIGN KEY ("ventaId") REFERENCES "Venta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pago" ADD CONSTRAINT "Pago_cajaId_fkey" FOREIGN KEY ("cajaId") REFERENCES "Caja"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenTrabajo" ADD CONSTRAINT "OrdenTrabajo_ventaId_fkey" FOREIGN KEY ("ventaId") REFERENCES "Venta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenTrabajo" ADD CONSTRAINT "OrdenTrabajo_recetaId_fkey" FOREIGN KEY ("recetaId") REFERENCES "Receta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenTrabajo" ADD CONSTRAINT "OrdenTrabajo_laboratorioId_fkey" FOREIGN KEY ("laboratorioId") REFERENCES "Proveedor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

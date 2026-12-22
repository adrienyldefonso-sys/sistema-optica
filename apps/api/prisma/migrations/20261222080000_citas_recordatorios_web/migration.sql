-- CreateEnum
CREATE TYPE "EstadoCita" AS ENUM ('SOLICITADA', 'CONFIRMADA', 'ATENDIDA', 'NO_ASISTIO', 'CANCELADA');

-- CreateEnum
CREATE TYPE "OrigenCita" AS ENUM ('OPTICA', 'WEB');

-- CreateEnum
CREATE TYPE "TipoRecordatorio" AS ENUM ('CITA', 'TRABAJO_LISTO', 'CONTROL_ANUAL');

-- CreateEnum
CREATE TYPE "CanalRecordatorio" AS ENUM ('WHATSAPP', 'CORREO');

-- CreateEnum
CREATE TYPE "EstadoRecordatorio" AS ENUM ('PENDIENTE', 'SIMULADO', 'ENVIADO', 'FALLIDO');

-- CreateTable
CREATE TABLE "Cita" (
    "id" TEXT NOT NULL,
    "sedeId" TEXT NOT NULL,
    "optometristaId" TEXT NOT NULL,
    "pacienteId" TEXT,
    "nombre" TEXT NOT NULL,
    "telefono" TEXT NOT NULL,
    "email" TEXT,
    "inicio" TIMESTAMP(3) NOT NULL,
    "fin" TIMESTAMP(3) NOT NULL,
    "motivo" TEXT,
    "notas" TEXT,
    "estado" "EstadoCita" NOT NULL DEFAULT 'CONFIRMADA',
    "origen" "OrigenCita" NOT NULL DEFAULT 'OPTICA',
    "consentimientoEn" TIMESTAMP(3),
    "creadaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Cita_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HorarioAtencion" (
    "id" TEXT NOT NULL,
    "optometristaId" TEXT NOT NULL,
    "diaSemana" INTEGER NOT NULL,
    "desde" INTEGER NOT NULL,
    "hasta" INTEGER NOT NULL,

    CONSTRAINT "HorarioAtencion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BloqueoAgenda" (
    "id" TEXT NOT NULL,
    "optometristaId" TEXT NOT NULL,
    "desde" DATE NOT NULL,
    "hasta" DATE NOT NULL,
    "motivo" TEXT,

    CONSTRAINT "BloqueoAgenda_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Recordatorio" (
    "id" TEXT NOT NULL,
    "clave" TEXT NOT NULL,
    "tipo" "TipoRecordatorio" NOT NULL,
    "canal" "CanalRecordatorio" NOT NULL,
    "destino" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "mensaje" TEXT NOT NULL,
    "pacienteId" TEXT,
    "estado" "EstadoRecordatorio" NOT NULL DEFAULT 'PENDIENTE',
    "error" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "enviadoEn" TIMESTAMP(3),

    CONSTRAINT "Recordatorio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConfiguracionWeb" (
    "id" TEXT NOT NULL DEFAULT 'web',
    "telefono" TEXT,
    "whatsapp" TEXT,
    "email" TEXT,
    "horario" TEXT,
    "facebook" TEXT,
    "instagram" TEXT,
    "tiktok" TEXT,
    "mapa" TEXT,
    "reservas" BOOLEAN NOT NULL DEFAULT true,
    "duracionCita" INTEGER NOT NULL DEFAULT 30,
    "mostrarPrecios" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ConfiguracionWeb_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Cita_optometristaId_inicio_idx" ON "Cita"("optometristaId", "inicio");

-- CreateIndex
CREATE INDEX "Cita_inicio_idx" ON "Cita"("inicio");

-- CreateIndex
CREATE INDEX "Cita_pacienteId_inicio_idx" ON "Cita"("pacienteId", "inicio");

-- CreateIndex
CREATE INDEX "Cita_telefono_inicio_idx" ON "Cita"("telefono", "inicio");

-- CreateIndex
CREATE INDEX "HorarioAtencion_optometristaId_idx" ON "HorarioAtencion"("optometristaId");

-- CreateIndex
CREATE INDEX "BloqueoAgenda_optometristaId_hasta_idx" ON "BloqueoAgenda"("optometristaId", "hasta");

-- CreateIndex
CREATE UNIQUE INDEX "Recordatorio_clave_key" ON "Recordatorio"("clave");

-- CreateIndex
CREATE INDEX "Recordatorio_estado_creadoEn_idx" ON "Recordatorio"("estado", "creadoEn");

-- CreateIndex
CREATE INDEX "Recordatorio_creadoEn_idx" ON "Recordatorio"("creadoEn");

-- AddForeignKey
ALTER TABLE "Cita" ADD CONSTRAINT "Cita_sedeId_fkey" FOREIGN KEY ("sedeId") REFERENCES "Sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cita" ADD CONSTRAINT "Cita_optometristaId_fkey" FOREIGN KEY ("optometristaId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cita" ADD CONSTRAINT "Cita_pacienteId_fkey" FOREIGN KEY ("pacienteId") REFERENCES "Paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HorarioAtencion" ADD CONSTRAINT "HorarioAtencion_optometristaId_fkey" FOREIGN KEY ("optometristaId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BloqueoAgenda" ADD CONSTRAINT "BloqueoAgenda_optometristaId_fkey" FOREIGN KEY ("optometristaId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recordatorio" ADD CONSTRAINT "Recordatorio_pacienteId_fkey" FOREIGN KEY ("pacienteId") REFERENCES "Paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Cita"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "HorarioAtencion"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "BloqueoAgenda"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Recordatorio"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "ConfiguracionWeb"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();

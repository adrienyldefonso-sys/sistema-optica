-- Pacientes, historial clínico y recetas. Las tablas aún no tienen datos: ningún
-- módulo anterior escribe en ellas.

-- Búsqueda por fragmentos, sin tildes, en menos de 2 segundos con 50 000 pacientes.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- CreateEnum
CREATE TYPE "TipoDocumento" AS ENUM ('DNI', 'CARNE_EXTRANJERIA', 'PASAPORTE');

-- CreateEnum
CREATE TYPE "Parentesco" AS ENUM ('MADRE', 'PADRE', 'TUTOR', 'OTRO');

-- CreateEnum
CREATE TYPE "BasePrisma" AS ENUM ('SUPERIOR', 'INFERIOR', 'INTERNA', 'EXTERNA');

-- CreateEnum
CREATE TYPE "CategoriaArchivo" AS ENUM ('EXAMEN', 'FOTO', 'RECETA_EXTERNA', 'CONSENTIMIENTO', 'OTRO');

-- DropIndex
DROP INDEX "Paciente_dni_key";

-- DropIndex
DROP INDEX "Paciente_telefono_idx";

-- AlterTable
ALTER TABLE "Consulta" ADD COLUMN     "examen" TEXT;

-- AlterTable
ALTER TABLE "Paciente" RENAME COLUMN "dni" TO "numeroDocumento";
ALTER TABLE "Paciente" DROP COLUMN "consentimientoDatos",
ADD COLUMN     "busqueda" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "consentimientoEn" TIMESTAMP(3),
ADD COLUMN     "parentesco" "Parentesco",
ADD COLUMN     "tipoDocumento" "TipoDocumento" NOT NULL DEFAULT 'DNI';

-- AlterTable
ALTER TABLE "Receta" DROP COLUMN "adicion",
DROP COLUMN "prisma",
ADD COLUMN     "especialistaExterno" TEXT,
ADD COLUMN     "fecha" DATE NOT NULL,
ADD COLUMN     "observaciones" TEXT,
ADD COLUMN     "odAdicion" DECIMAL(4,2),
ADD COLUMN     "odAgudeza" TEXT,
ADD COLUMN     "odBase" "BasePrisma",
ADD COLUMN     "odPrisma" DECIMAL(4,2),
ADD COLUMN     "oiAdicion" DECIMAL(4,2),
ADD COLUMN     "oiAgudeza" TEXT,
ADD COLUMN     "oiBase" "BasePrisma",
ADD COLUMN     "oiPrisma" DECIMAL(4,2),
ADD COLUMN     "optometristaId" TEXT NOT NULL,
ALTER COLUMN "vence" SET NOT NULL;

-- CreateTable
CREATE TABLE "Archivo" (
    "id" TEXT NOT NULL,
    "pacienteId" TEXT NOT NULL,
    "categoria" "CategoriaArchivo" NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "tamano" INTEGER NOT NULL,
    "contenido" BYTEA NOT NULL,
    "subidoPorId" TEXT NOT NULL,
    "subidoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Archivo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Archivo_pacienteId_subidoEn_idx" ON "Archivo"("pacienteId", "subidoEn");

-- CreateIndex
CREATE INDEX "Consulta_pacienteId_fecha_idx" ON "Consulta"("pacienteId", "fecha");

-- CreateIndex
CREATE INDEX "Paciente_apoderadoId_idx" ON "Paciente"("apoderadoId");

-- CreateIndex
CREATE INDEX "Paciente_busqueda_idx" ON "Paciente" USING GIN ("busqueda" gin_trgm_ops);

-- CreateIndex
CREATE UNIQUE INDEX "Paciente_tipoDocumento_numeroDocumento_key" ON "Paciente"("tipoDocumento", "numeroDocumento");

-- CreateIndex
CREATE INDEX "Receta_pacienteId_fecha_idx" ON "Receta"("pacienteId", "fecha");

-- CreateIndex
CREATE INDEX "Receta_fecha_creadaEn_idx" ON "Receta"("fecha", "creadaEn");

-- AddForeignKey
ALTER TABLE "Receta" ADD CONSTRAINT "Receta_optometristaId_fkey" FOREIGN KEY ("optometristaId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Archivo" ADD CONSTRAINT "Archivo_pacienteId_fkey" FOREIGN KEY ("pacienteId") REFERENCES "Paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Archivo" ADD CONSTRAINT "Archivo_subidoPorId_fkey" FOREIGN KEY ("subidoPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE FUNCTION paciente_busqueda() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW."busqueda" := lower(unaccent(concat_ws(' ',
    NEW."nombres", NEW."apellidos", NEW."numeroDocumento", NEW."telefono")));
  RETURN NEW;
END;
$$;
CREATE TRIGGER busqueda BEFORE INSERT OR UPDATE ON "Paciente"
  FOR EACH ROW EXECUTE FUNCTION paciente_busqueda();

-- `busqueda` se deduce de otras columnas: no aporta nada a la bitácora.
DROP TRIGGER auditar ON "Paciente";
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Paciente"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio('busqueda');

-- La bitácora guarda qué archivo se subió o borró, no una copia de su contenido.
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Archivo"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio('contenido');

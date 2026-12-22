-- CreateEnum
CREATE TYPE "EstadoConteo" AS ENUM ('ABIERTO', 'APLICADO', 'ANULADO');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TipoMovimiento" ADD VALUE 'ROTURA';
ALTER TYPE "TipoMovimiento" ADD VALUE 'GARANTIA';

-- DropForeignKey
ALTER TABLE "MovimientoInventario" DROP CONSTRAINT "MovimientoInventario_lunaVarianteId_fkey";

-- DropForeignKey
ALTER TABLE "MovimientoInventario" DROP CONSTRAINT "MovimientoInventario_monturaId_fkey";

-- DropIndex
DROP INDEX "MovimientoInventario_lunaVarianteId_fecha_idx";

-- DropIndex
DROP INDEX "MovimientoInventario_monturaId_fecha_idx";

-- AlterTable
ALTER TABLE "CalidadLuna" ADD COLUMN     "cilindroMin" DECIMAL(5,2) NOT NULL DEFAULT -2,
ADD COLUMN     "esferaMax" DECIMAL(5,2) NOT NULL DEFAULT 4,
ADD COLUMN     "esferaMin" DECIMAL(5,2) NOT NULL DEFAULT -4;

-- AlterTable
ALTER TABLE "LunaVariante" ALTER COLUMN "costoPromedio" SET DATA TYPE DECIMAL(12,4),
ALTER COLUMN "precioVenta" DROP NOT NULL;

-- AlterTable
ALTER TABLE "MovimientoInventario" ADD COLUMN     "numero" SERIAL NOT NULL,
ADD COLUMN     "proveedorId" TEXT,
ALTER COLUMN "costoUnitario" SET DATA TYPE DECIMAL(12,4);

-- CreateTable
CREATE TABLE "ConteoInventario" (
    "id" TEXT NOT NULL,
    "sedeId" TEXT NOT NULL,
    "calidadId" TEXT NOT NULL,
    "tipoVision" "TipoVision" NOT NULL,
    "estado" "EstadoConteo" NOT NULL DEFAULT 'ABIERTO',
    "creadoPorId" TEXT NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cerradoPorId" TEXT,
    "cerradoEn" TIMESTAMP(3),

    CONSTRAINT "ConteoInventario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConteoLinea" (
    "id" TEXT NOT NULL,
    "conteoId" TEXT NOT NULL,
    "esfera" DECIMAL(5,2) NOT NULL,
    "cilindro" DECIMAL(5,2) NOT NULL,
    "stockSistema" INTEGER NOT NULL,
    "contado" INTEGER NOT NULL,

    CONSTRAINT "ConteoLinea_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ConteoInventario_sedeId_creadoEn_idx" ON "ConteoInventario"("sedeId", "creadoEn");

-- CreateIndex
CREATE UNIQUE INDEX "ConteoLinea_conteoId_esfera_cilindro_key" ON "ConteoLinea"("conteoId", "esfera", "cilindro");

-- CreateIndex
CREATE UNIQUE INDEX "MovimientoInventario_numero_key" ON "MovimientoInventario"("numero");

-- CreateIndex
CREATE INDEX "MovimientoInventario_lunaVarianteId_numero_idx" ON "MovimientoInventario"("lunaVarianteId", "numero");

-- CreateIndex
CREATE INDEX "MovimientoInventario_monturaId_numero_idx" ON "MovimientoInventario"("monturaId", "numero");

-- CreateIndex
CREATE INDEX "MovimientoInventario_fecha_idx" ON "MovimientoInventario"("fecha");

-- AddForeignKey
ALTER TABLE "MovimientoInventario" ADD CONSTRAINT "MovimientoInventario_lunaVarianteId_fkey" FOREIGN KEY ("lunaVarianteId") REFERENCES "LunaVariante"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimientoInventario" ADD CONSTRAINT "MovimientoInventario_monturaId_fkey" FOREIGN KEY ("monturaId") REFERENCES "Montura"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimientoInventario" ADD CONSTRAINT "MovimientoInventario_proveedorId_fkey" FOREIGN KEY ("proveedorId") REFERENCES "Proveedor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConteoInventario" ADD CONSTRAINT "ConteoInventario_sedeId_fkey" FOREIGN KEY ("sedeId") REFERENCES "Sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConteoInventario" ADD CONSTRAINT "ConteoInventario_calidadId_fkey" FOREIGN KEY ("calidadId") REFERENCES "CalidadLuna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConteoInventario" ADD CONSTRAINT "ConteoInventario_creadoPorId_fkey" FOREIGN KEY ("creadoPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConteoInventario" ADD CONSTRAINT "ConteoInventario_cerradoPorId_fkey" FOREIGN KEY ("cerradoPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConteoLinea" ADD CONSTRAINT "ConteoLinea_conteoId_fkey" FOREIGN KEY ("conteoId") REFERENCES "ConteoInventario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Reglas del inventario que Prisma no expresa (RNF-06) -----------------------

ALTER TABLE "LunaVariante"
  ADD CONSTRAINT "LunaVariante_stock_no_negativo" CHECK ("stockActual" >= 0 AND "stockMinimo" >= 0),
  -- El cilindro positivo es la misma luna transpuesta: guardarlo duplicaría el producto.
  ADD CONSTRAINT "LunaVariante_medida_valida" CHECK (
    "cilindro" <= 0 AND "esfera" % 0.25 = 0 AND "cilindro" % 0.25 = 0
  );

ALTER TABLE "MovimientoInventario"
  ADD CONSTRAINT "MovimientoInventario_un_producto" CHECK (num_nonnulls("lunaVarianteId", "monturaId") = 1),
  ADD CONSTRAINT "MovimientoInventario_cantidades" CHECK ("cantidad" <> 0 AND "saldo" >= 0);

ALTER TABLE "ConteoLinea"
  ADD CONSTRAINT "ConteoLinea_contado_no_negativo" CHECK ("contado" >= 0);

-- El kardex es de solo inserción: un error se corrige con otro movimiento.
CREATE FUNCTION kardex_inmutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'El kardex no se puede modificar ni borrar';
END;
$$;

CREATE TRIGGER inmutable BEFORE UPDATE OR DELETE OR TRUNCATE ON "MovimientoInventario"
  FOR EACH STATEMENT EXECUTE FUNCTION kardex_inmutable();

-- Al confirmar la transacción, el stock de cada luna debe ser el último saldo de
-- su kardex. Así nadie puede cambiarlo sin registrar el movimiento.
CREATE FUNCTION stock_segun_kardex() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  variante text := CASE TG_TABLE_NAME
    WHEN 'LunaVariante' THEN to_jsonb(NEW) ->> 'id'
    ELSE to_jsonb(NEW) ->> 'lunaVarianteId'
  END;
  stock int;
  ultimo int;
BEGIN
  SELECT "stockActual" INTO stock FROM "LunaVariante" WHERE "id" = variante;
  IF NOT FOUND THEN
    RETURN NULL; -- montura, o variante borrada en la misma transacción
  END IF;
  SELECT "saldo" INTO ultimo FROM "MovimientoInventario"
    WHERE "lunaVarianteId" = variante ORDER BY "numero" DESC LIMIT 1;
  IF stock <> coalesce(ultimo, 0) THEN
    RAISE EXCEPTION 'El stock de la luna % (%) no coincide con su kardex (%)', variante, stock, coalesce(ultimo, 0);
  END IF;
  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER stock_segun_kardex AFTER INSERT OR UPDATE OF "stockActual" ON "LunaVariante"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION stock_segun_kardex();
CREATE CONSTRAINT TRIGGER stock_segun_kardex AFTER INSERT ON "MovimientoInventario"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION stock_segun_kardex();

CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "ConteoInventario"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "ConteoLinea"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();

-- Las tres calidades con las que trabaja la óptica.
SELECT set_config('app.usuario_id', 'sistema', false);
INSERT INTO "CalidadLuna" ("id", "nombre", "material", "tratamientos") VALUES
  (gen_random_uuid(), 'Resina antireflex', 'Resina CR-39', '{Antirreflejo}'),
  (gen_random_uuid(), 'Blue protect', 'Resina', '{Antirreflejo,"Filtro de luz azul"}'),
  (gen_random_uuid(), 'Fotomatic blue', 'Resina', '{Antirreflejo,"Filtro de luz azul",Fotocromático}')
ON CONFLICT ("nombre") DO NOTHING;
SELECT set_config('app.usuario_id', '', false);

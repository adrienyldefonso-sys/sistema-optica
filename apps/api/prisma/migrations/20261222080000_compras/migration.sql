-- CreateEnum
CREATE TYPE "EstadoOrdenCompra" AS ENUM ('BORRADOR', 'PENDIENTE', 'PARCIAL', 'RECIBIDA', 'CERRADA', 'ANULADA');

-- AlterTable
ALTER TABLE "Proveedor" ADD COLUMN     "activo" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "direccion" TEXT,
ADD COLUMN     "email" TEXT,
ADD COLUMN     "telefono" TEXT;

-- CreateTable
CREATE TABLE "OrdenCompra" (
    "id" TEXT NOT NULL,
    "numero" SERIAL NOT NULL,
    "sedeId" TEXT NOT NULL,
    "proveedorId" TEXT NOT NULL,
    "estado" "EstadoOrdenCompra" NOT NULL DEFAULT 'BORRADOR',
    "fechaEsperada" DATE,
    "observaciones" TEXT,
    "creadaPorId" TEXT NOT NULL,
    "creadaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pedidaEn" TIMESTAMP(3),
    "cerradaPorId" TEXT,
    "cerradaEn" TIMESTAMP(3),
    "motivoCierre" TEXT,

    CONSTRAINT "OrdenCompra_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrdenCompraLinea" (
    "id" TEXT NOT NULL,
    "ordenId" TEXT NOT NULL,
    "lunaVarianteId" TEXT,
    "articuloId" TEXT,
    "cantidad" INTEGER NOT NULL,
    "recibido" INTEGER NOT NULL DEFAULT 0,
    "costoUnitario" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "OrdenCompraLinea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Recepcion" (
    "id" TEXT NOT NULL,
    "ordenId" TEXT NOT NULL,
    "documento" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Recepcion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecepcionLinea" (
    "id" TEXT NOT NULL,
    "recepcionId" TEXT NOT NULL,
    "lineaId" TEXT NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "costoUnitario" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "RecepcionLinea_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OrdenCompra_numero_key" ON "OrdenCompra"("numero");

-- CreateIndex
CREATE INDEX "OrdenCompra_sedeId_creadaEn_idx" ON "OrdenCompra"("sedeId", "creadaEn");

-- CreateIndex
CREATE INDEX "OrdenCompra_proveedorId_idx" ON "OrdenCompra"("proveedorId");

-- CreateIndex
CREATE INDEX "OrdenCompraLinea_lunaVarianteId_idx" ON "OrdenCompraLinea"("lunaVarianteId");

-- CreateIndex
CREATE INDEX "OrdenCompraLinea_articuloId_idx" ON "OrdenCompraLinea"("articuloId");

-- CreateIndex
CREATE UNIQUE INDEX "OrdenCompraLinea_ordenId_lunaVarianteId_key" ON "OrdenCompraLinea"("ordenId", "lunaVarianteId");

-- CreateIndex
CREATE UNIQUE INDEX "OrdenCompraLinea_ordenId_articuloId_key" ON "OrdenCompraLinea"("ordenId", "articuloId");

-- CreateIndex
CREATE INDEX "Recepcion_ordenId_idx" ON "Recepcion"("ordenId");

-- CreateIndex
CREATE INDEX "RecepcionLinea_recepcionId_idx" ON "RecepcionLinea"("recepcionId");

-- CreateIndex
CREATE INDEX "RecepcionLinea_lineaId_idx" ON "RecepcionLinea"("lineaId");

-- AddForeignKey
ALTER TABLE "OrdenCompra" ADD CONSTRAINT "OrdenCompra_sedeId_fkey" FOREIGN KEY ("sedeId") REFERENCES "Sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenCompra" ADD CONSTRAINT "OrdenCompra_proveedorId_fkey" FOREIGN KEY ("proveedorId") REFERENCES "Proveedor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenCompra" ADD CONSTRAINT "OrdenCompra_creadaPorId_fkey" FOREIGN KEY ("creadaPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenCompra" ADD CONSTRAINT "OrdenCompra_cerradaPorId_fkey" FOREIGN KEY ("cerradaPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenCompraLinea" ADD CONSTRAINT "OrdenCompraLinea_ordenId_fkey" FOREIGN KEY ("ordenId") REFERENCES "OrdenCompra"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenCompraLinea" ADD CONSTRAINT "OrdenCompraLinea_lunaVarianteId_fkey" FOREIGN KEY ("lunaVarianteId") REFERENCES "LunaVariante"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenCompraLinea" ADD CONSTRAINT "OrdenCompraLinea_articuloId_fkey" FOREIGN KEY ("articuloId") REFERENCES "Articulo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recepcion" ADD CONSTRAINT "Recepcion_ordenId_fkey" FOREIGN KEY ("ordenId") REFERENCES "OrdenCompra"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recepcion" ADD CONSTRAINT "Recepcion_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecepcionLinea" ADD CONSTRAINT "RecepcionLinea_recepcionId_fkey" FOREIGN KEY ("recepcionId") REFERENCES "Recepcion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecepcionLinea" ADD CONSTRAINT "RecepcionLinea_lineaId_fkey" FOREIGN KEY ("lineaId") REFERENCES "OrdenCompraLinea"("id") ON DELETE RESTRICT ON UPDATE CASCADE;



-- Reglas que Prisma no expresa -----------------------------------------------

ALTER TABLE "OrdenCompraLinea"
  ADD CONSTRAINT "OrdenCompraLinea_un_producto" CHECK (num_nonnulls("lunaVarianteId", "articuloId") = 1),
  ADD CONSTRAINT "OrdenCompraLinea_cantidades" CHECK (
    "cantidad" > 0 AND "recibido" BETWEEN 0 AND "cantidad" AND "costoUnitario" >= 0
  );
ALTER TABLE "RecepcionLinea"
  ADD CONSTRAINT "RecepcionLinea_cantidades" CHECK ("cantidad" > 0 AND "costoUnitario" >= 0);

CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "OrdenCompra"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "OrdenCompraLinea"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Recepcion"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "RecepcionLinea"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();

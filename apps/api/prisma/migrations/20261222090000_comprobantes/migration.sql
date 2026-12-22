-- CreateEnum
CREATE TYPE "TipoComprobante" AS ENUM ('BOLETA', 'FACTURA', 'NOTA_CREDITO_BOLETA', 'NOTA_CREDITO_FACTURA');

-- CreateEnum
CREATE TYPE "EstadoComprobante" AS ENUM ('PENDIENTE', 'ACEPTADO', 'RECHAZADO');

-- CreateEnum
CREATE TYPE "ModoFacturacion" AS ENUM ('PRUEBA', 'PRODUCCION');

-- CreateEnum
CREATE TYPE "MotivoNotaCredito" AS ENUM ('ANULACION', 'ERROR_EN_RUC', 'DEVOLUCION_TOTAL', 'DEVOLUCION_PARCIAL');

-- CreateTable
CREATE TABLE "DatosFiscales" (
    "id" TEXT NOT NULL DEFAULT 'unico',
    "ruc" TEXT NOT NULL,
    "razonSocial" TEXT NOT NULL,
    "nombreComercial" TEXT,
    "direccion" TEXT NOT NULL,
    "ubigeo" TEXT NOT NULL,

    CONSTRAINT "DatosFiscales_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SerieComprobante" (
    "id" TEXT NOT NULL,
    "sedeId" TEXT NOT NULL,
    "modo" "ModoFacturacion" NOT NULL,
    "tipo" "TipoComprobante" NOT NULL,
    "serie" TEXT NOT NULL,
    "ultimo" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SerieComprobante_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Comprobante" (
    "id" TEXT NOT NULL,
    "ventaId" TEXT NOT NULL,
    "modo" "ModoFacturacion" NOT NULL,
    "tipo" "TipoComprobante" NOT NULL,
    "serie" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "emitidoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuarioId" TEXT NOT NULL,
    "emisor" JSONB NOT NULL,
    "clienteTipo" TEXT NOT NULL,
    "clienteNumero" TEXT NOT NULL,
    "clienteNombre" TEXT NOT NULL,
    "clienteDireccion" TEXT,
    "lineas" JSONB NOT NULL,
    "gravada" DECIMAL(10,2) NOT NULL,
    "igv" DECIMAL(10,2) NOT NULL,
    "total" DECIMAL(10,2) NOT NULL,
    "modificaId" TEXT,
    "motivo" "MotivoNotaCredito",
    "anulado" BOOLEAN NOT NULL DEFAULT false,
    "estado" "EstadoComprobante" NOT NULL DEFAULT 'PENDIENTE',
    "intentos" INTEGER NOT NULL DEFAULT 0,
    "proximoIntento" TIMESTAMP(3),
    "mensaje" TEXT,
    "codigoHash" TEXT,
    "respondidoEn" TIMESTAMP(3),

    CONSTRAINT "Comprobante_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SerieComprobante_sedeId_modo_tipo_key" ON "SerieComprobante"("sedeId", "modo", "tipo");

-- CreateIndex
CREATE UNIQUE INDEX "SerieComprobante_modo_serie_key" ON "SerieComprobante"("modo", "serie");

-- CreateIndex
CREATE INDEX "Comprobante_ventaId_idx" ON "Comprobante"("ventaId");

-- CreateIndex
CREATE INDEX "Comprobante_modificaId_idx" ON "Comprobante"("modificaId");

-- CreateIndex
CREATE INDEX "Comprobante_estado_proximoIntento_idx" ON "Comprobante"("estado", "proximoIntento");

-- CreateIndex
CREATE INDEX "Comprobante_emitidoEn_idx" ON "Comprobante"("emitidoEn");

-- CreateIndex
CREATE UNIQUE INDEX "Comprobante_modo_serie_numero_key" ON "Comprobante"("modo", "serie", "numero");

-- AddForeignKey
ALTER TABLE "SerieComprobante" ADD CONSTRAINT "SerieComprobante_sedeId_fkey" FOREIGN KEY ("sedeId") REFERENCES "Sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comprobante" ADD CONSTRAINT "Comprobante_ventaId_fkey" FOREIGN KEY ("ventaId") REFERENCES "Venta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comprobante" ADD CONSTRAINT "Comprobante_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comprobante" ADD CONSTRAINT "Comprobante_modificaId_fkey" FOREIGN KEY ("modificaId") REFERENCES "Comprobante"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Reglas que Prisma no expresa -----------------------------------------------

ALTER TABLE "DatosFiscales" ADD CONSTRAINT "DatosFiscales_una_fila" CHECK ("id" = 'unico');

ALTER TABLE "Comprobante"
  ADD CONSTRAINT "Comprobante_importes" CHECK ("total" > 0 AND "gravada" + "igv" = "total"),
  ADD CONSTRAINT "Comprobante_nota" CHECK (
    ("tipo" IN ('NOTA_CREDITO_BOLETA', 'NOTA_CREDITO_FACTURA'))
      = ("modificaId" IS NOT NULL AND "motivo" IS NOT NULL)
  );

-- Una venta lleva una sola boleta o factura vigente por modo.
CREATE UNIQUE INDEX "Comprobante_uno_vigente" ON "Comprobante" ("ventaId", "modo")
  WHERE "modificaId" IS NULL AND "estado" <> 'RECHAZADO' AND NOT "anulado";

-- Lo declarado no cambia; después de emitir solo se registra cómo va el envío.
CREATE FUNCTION comprobante_inmutable() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  envio text[] := '{anulado,estado,intentos,proximoIntento,mensaje,codigoHash,respondidoEn}';
BEGIN
  IF TG_OP = 'DELETE' OR to_jsonb(NEW) - envio <> to_jsonb(OLD) - envio THEN
    RAISE EXCEPTION 'Un comprobante emitido no se puede modificar ni borrar';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER inmutable BEFORE UPDATE OR DELETE ON "Comprobante"
  FOR EACH ROW EXECUTE FUNCTION comprobante_inmutable();

CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "DatosFiscales"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "SerieComprobante"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Comprobante"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio('intentos', 'proximoIntento');

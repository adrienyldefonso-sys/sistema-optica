-- Monturas y accesorios, ventas, caja y órdenes de trabajo. Las tablas que cambia
-- (Montura, Venta, Pago, Caja, OrdenTrabajo) aún no tienen datos: ningún módulo
-- anterior escribe en ellas.

-- CreateEnum
CREATE TYPE "TipoArticulo" AS ENUM ('MONTURA', 'ACCESORIO', 'LENTE_CONTACTO');

-- CreateEnum
CREATE TYPE "TipoLinea" AS ENUM ('LUNA', 'ARTICULO', 'SERVICIO');

-- CreateEnum
CREATE TYPE "Ojo" AS ENUM ('OD', 'OI');

-- CreateEnum
CREATE TYPE "OrigenLuna" AS ENUM ('STOCK', 'LABORATORIO');

-- CreateEnum
CREATE TYPE "TipoDevolucion" AS ENUM ('DEVOLUCION', 'GARANTIA');

-- CreateEnum
CREATE TYPE "TipoMovimientoCaja" AS ENUM ('INGRESO', 'EGRESO');

-- AlterEnum
ALTER TYPE "EstadoOrden" ADD VALUE 'ANULADA';

-- DropForeignKey
ALTER TABLE "MovimientoInventario" DROP CONSTRAINT "MovimientoInventario_monturaId_fkey";

-- DropIndex
DROP INDEX "MovimientoInventario_monturaId_numero_idx";

-- AlterTable
ALTER TABLE "Caja" ADD COLUMN     "abiertaPorId" TEXT NOT NULL,
ADD COLUMN     "cerradaPorId" TEXT,
ADD COLUMN     "montoEsperado" DECIMAL(10,2),
ADD COLUMN     "observaciones" TEXT;

-- AlterTable
ALTER TABLE "LunaVariante" DROP COLUMN "precioVenta";

-- AlterTable
ALTER TABLE "MovimientoInventario" DROP COLUMN "monturaId",
ADD COLUMN     "articuloId" TEXT,
ADD COLUMN     "loteId" TEXT;

-- AlterTable
ALTER TABLE "OrdenTrabajo" ADD COLUMN     "creadaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "garantia" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "fechaPrometida" SET DATA TYPE DATE;

-- AlterTable
ALTER TABLE "Pago" ADD COLUMN     "referencia" TEXT,
ADD COLUMN     "usuarioId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Venta" DROP COLUMN "comprobante",
DROP COLUMN "detalles",
ADD COLUMN     "creadaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "devuelto" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN     "monturaPropia" TEXT,
ADD COLUMN     "motivoAnulada" TEXT,
ADD COLUMN     "numero" SERIAL NOT NULL,
ADD COLUMN     "observaciones" TEXT,
ADD COLUMN     "recetaId" TEXT,
ADD COLUMN     "sedeId" TEXT NOT NULL,
ADD COLUMN     "subtotal" DECIMAL(10,2) NOT NULL,
ADD COLUMN     "validaHasta" DATE NOT NULL;

-- DropTable
DROP TABLE "Montura";

-- CreateTable
CREATE TABLE "PrecioLuna" (
    "id" TEXT NOT NULL,
    "calidadId" TEXT NOT NULL,
    "tipoVision" "TipoVision" NOT NULL,
    "esferaHasta" DECIMAL(5,2) NOT NULL,
    "cilindroHasta" DECIMAL(5,2) NOT NULL,
    "precio" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "PrecioLuna_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Articulo" (
    "id" TEXT NOT NULL,
    "numero" SERIAL NOT NULL,
    "sedeId" TEXT NOT NULL,
    "tipo" "TipoArticulo" NOT NULL,
    "marca" TEXT NOT NULL,
    "modelo" TEXT NOT NULL,
    "color" TEXT,
    "material" TEXT,
    "talla" TEXT,
    "graduacion" TEXT,
    "codigoBarras" TEXT NOT NULL,
    "porLote" BOOLEAN NOT NULL DEFAULT false,
    "stock" INTEGER NOT NULL DEFAULT 0,
    "stockMinimo" INTEGER NOT NULL DEFAULT 0,
    "costoPromedio" DECIMAL(12,4) NOT NULL DEFAULT 0,
    "precio" DECIMAL(10,2) NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "busqueda" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "Articulo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lote" (
    "id" TEXT NOT NULL,
    "articuloId" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "vence" DATE NOT NULL,
    "stock" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Lote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Servicio" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "precio" DECIMAL(10,2) NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Servicio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LimiteDescuento" (
    "rol" "Rol" NOT NULL,
    "porcentaje" DECIMAL(5,2) NOT NULL,

    CONSTRAINT "LimiteDescuento_pkey" PRIMARY KEY ("rol")
);

-- CreateTable
CREATE TABLE "VentaLinea" (
    "id" TEXT NOT NULL,
    "ventaId" TEXT NOT NULL,
    "posicion" INTEGER NOT NULL,
    "tipo" "TipoLinea" NOT NULL,
    "descripcion" TEXT NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "devueltas" INTEGER NOT NULL DEFAULT 0,
    "precioUnitario" DECIMAL(10,2) NOT NULL,
    "importe" DECIMAL(10,2) NOT NULL,
    "costoUnitario" DECIMAL(12,4),
    "articuloId" TEXT,
    "servicioId" TEXT,
    "calidadId" TEXT,
    "tipoVision" "TipoVision",
    "ojo" "Ojo",
    "esfera" DECIMAL(5,2),
    "cilindro" DECIMAL(5,2),
    "eje" INTEGER,
    "adicion" DECIMAL(4,2),

    CONSTRAINT "VentaLinea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Devolucion" (
    "id" TEXT NOT NULL,
    "ventaId" TEXT NOT NULL,
    "tipo" "TipoDevolucion" NOT NULL,
    "motivo" TEXT NOT NULL,
    "importe" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "usuarioId" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Devolucion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DevolucionLinea" (
    "id" TEXT NOT NULL,
    "devolucionId" TEXT NOT NULL,
    "lineaId" TEXT NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "reingresa" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "DevolucionLinea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MovimientoCaja" (
    "id" TEXT NOT NULL,
    "cajaId" TEXT NOT NULL,
    "tipo" "TipoMovimientoCaja" NOT NULL,
    "monto" DECIMAL(10,2) NOT NULL,
    "concepto" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MovimientoCaja_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrdenLuna" (
    "id" TEXT NOT NULL,
    "ordenId" TEXT NOT NULL,
    "lineaId" TEXT NOT NULL,
    "origen" "OrigenLuna" NOT NULL,

    CONSTRAINT "OrdenLuna_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrdenEvento" (
    "id" TEXT NOT NULL,
    "ordenId" TEXT NOT NULL,
    "estado" "EstadoOrden" NOT NULL,
    "nota" TEXT,
    "usuarioId" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrdenEvento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PrecioLuna_calidadId_tipoVision_esferaHasta_cilindroHasta_key" ON "PrecioLuna"("calidadId", "tipoVision", "esferaHasta", "cilindroHasta");

-- CreateIndex
CREATE UNIQUE INDEX "Articulo_numero_key" ON "Articulo"("numero");

-- CreateIndex
CREATE INDEX "Articulo_sedeId_tipo_marca_modelo_idx" ON "Articulo"("sedeId", "tipo", "marca", "modelo");

-- CreateIndex
CREATE UNIQUE INDEX "Articulo_sedeId_codigoBarras_key" ON "Articulo"("sedeId", "codigoBarras");

-- CreateIndex
CREATE INDEX "Lote_vence_idx" ON "Lote"("vence");

-- CreateIndex
CREATE UNIQUE INDEX "Lote_articuloId_codigo_key" ON "Lote"("articuloId", "codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Servicio_nombre_key" ON "Servicio"("nombre");

-- CreateIndex
CREATE INDEX "VentaLinea_ventaId_idx" ON "VentaLinea"("ventaId");

-- CreateIndex
CREATE INDEX "VentaLinea_articuloId_idx" ON "VentaLinea"("articuloId");

-- CreateIndex
CREATE INDEX "VentaLinea_calidadId_idx" ON "VentaLinea"("calidadId");

-- CreateIndex
CREATE INDEX "Devolucion_ventaId_idx" ON "Devolucion"("ventaId");

-- CreateIndex
CREATE INDEX "DevolucionLinea_devolucionId_idx" ON "DevolucionLinea"("devolucionId");

-- CreateIndex
CREATE INDEX "MovimientoCaja_cajaId_idx" ON "MovimientoCaja"("cajaId");

-- CreateIndex
CREATE INDEX "OrdenLuna_lineaId_idx" ON "OrdenLuna"("lineaId");

-- CreateIndex
CREATE UNIQUE INDEX "OrdenLuna_ordenId_lineaId_key" ON "OrdenLuna"("ordenId", "lineaId");

-- CreateIndex
CREATE INDEX "OrdenEvento_ordenId_fecha_idx" ON "OrdenEvento"("ordenId", "fecha");

-- CreateIndex
CREATE INDEX "Caja_sedeId_abiertaEn_idx" ON "Caja"("sedeId", "abiertaEn");

-- CreateIndex
CREATE INDEX "MovimientoInventario_articuloId_numero_idx" ON "MovimientoInventario"("articuloId", "numero");

-- CreateIndex
CREATE INDEX "MovimientoInventario_loteId_idx" ON "MovimientoInventario"("loteId");

-- CreateIndex
CREATE INDEX "OrdenTrabajo_estado_fechaPrometida_idx" ON "OrdenTrabajo"("estado", "fechaPrometida");

-- CreateIndex
CREATE INDEX "OrdenTrabajo_ventaId_idx" ON "OrdenTrabajo"("ventaId");

-- CreateIndex
CREATE INDEX "OrdenTrabajo_recetaId_idx" ON "OrdenTrabajo"("recetaId");

-- CreateIndex
CREATE INDEX "Pago_ventaId_idx" ON "Pago"("ventaId");

-- CreateIndex
CREATE INDEX "Pago_cajaId_idx" ON "Pago"("cajaId");

-- CreateIndex
CREATE INDEX "Pago_fecha_idx" ON "Pago"("fecha");

-- CreateIndex
CREATE UNIQUE INDEX "Venta_numero_key" ON "Venta"("numero");

-- CreateIndex
CREATE INDEX "Venta_sedeId_estado_fecha_idx" ON "Venta"("sedeId", "estado", "fecha");

-- CreateIndex
CREATE INDEX "Venta_pacienteId_fecha_idx" ON "Venta"("pacienteId", "fecha");

-- AddForeignKey
ALTER TABLE "PrecioLuna" ADD CONSTRAINT "PrecioLuna_calidadId_fkey" FOREIGN KEY ("calidadId") REFERENCES "CalidadLuna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimientoInventario" ADD CONSTRAINT "MovimientoInventario_articuloId_fkey" FOREIGN KEY ("articuloId") REFERENCES "Articulo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimientoInventario" ADD CONSTRAINT "MovimientoInventario_loteId_fkey" FOREIGN KEY ("loteId") REFERENCES "Lote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Articulo" ADD CONSTRAINT "Articulo_sedeId_fkey" FOREIGN KEY ("sedeId") REFERENCES "Sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lote" ADD CONSTRAINT "Lote_articuloId_fkey" FOREIGN KEY ("articuloId") REFERENCES "Articulo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Venta" ADD CONSTRAINT "Venta_sedeId_fkey" FOREIGN KEY ("sedeId") REFERENCES "Sede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Venta" ADD CONSTRAINT "Venta_recetaId_fkey" FOREIGN KEY ("recetaId") REFERENCES "Receta"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VentaLinea" ADD CONSTRAINT "VentaLinea_ventaId_fkey" FOREIGN KEY ("ventaId") REFERENCES "Venta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VentaLinea" ADD CONSTRAINT "VentaLinea_articuloId_fkey" FOREIGN KEY ("articuloId") REFERENCES "Articulo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VentaLinea" ADD CONSTRAINT "VentaLinea_servicioId_fkey" FOREIGN KEY ("servicioId") REFERENCES "Servicio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VentaLinea" ADD CONSTRAINT "VentaLinea_calidadId_fkey" FOREIGN KEY ("calidadId") REFERENCES "CalidadLuna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Devolucion" ADD CONSTRAINT "Devolucion_ventaId_fkey" FOREIGN KEY ("ventaId") REFERENCES "Venta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Devolucion" ADD CONSTRAINT "Devolucion_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DevolucionLinea" ADD CONSTRAINT "DevolucionLinea_devolucionId_fkey" FOREIGN KEY ("devolucionId") REFERENCES "Devolucion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DevolucionLinea" ADD CONSTRAINT "DevolucionLinea_lineaId_fkey" FOREIGN KEY ("lineaId") REFERENCES "VentaLinea"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Caja" ADD CONSTRAINT "Caja_abiertaPorId_fkey" FOREIGN KEY ("abiertaPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Caja" ADD CONSTRAINT "Caja_cerradaPorId_fkey" FOREIGN KEY ("cerradaPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimientoCaja" ADD CONSTRAINT "MovimientoCaja_cajaId_fkey" FOREIGN KEY ("cajaId") REFERENCES "Caja"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimientoCaja" ADD CONSTRAINT "MovimientoCaja_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pago" ADD CONSTRAINT "Pago_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenLuna" ADD CONSTRAINT "OrdenLuna_ordenId_fkey" FOREIGN KEY ("ordenId") REFERENCES "OrdenTrabajo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenLuna" ADD CONSTRAINT "OrdenLuna_lineaId_fkey" FOREIGN KEY ("lineaId") REFERENCES "VentaLinea"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenEvento" ADD CONSTRAINT "OrdenEvento_ordenId_fkey" FOREIGN KEY ("ordenId") REFERENCES "OrdenTrabajo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrdenEvento" ADD CONSTRAINT "OrdenEvento_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Reglas que Prisma no expresa ------------------------------------------------

ALTER TABLE "MovimientoInventario"
  ADD CONSTRAINT "MovimientoInventario_un_producto" CHECK (num_nonnulls("lunaVarianteId", "articuloId") = 1),
  ADD CONSTRAINT "MovimientoInventario_lote_de_articulo" CHECK ("loteId" IS NULL OR "articuloId" IS NOT NULL);

ALTER TABLE "Articulo"
  ADD CONSTRAINT "Articulo_no_negativo" CHECK ("stock" >= 0 AND "stockMinimo" >= 0 AND "precio" >= 0);
ALTER TABLE "Lote"
  ADD CONSTRAINT "Lote_no_negativo" CHECK ("stock" >= 0);
ALTER TABLE "PrecioLuna"
  ADD CONSTRAINT "PrecioLuna_valido" CHECK ("esferaHasta" >= 0 AND "cilindroHasta" >= 0 AND "precio" > 0);
ALTER TABLE "LimiteDescuento"
  ADD CONSTRAINT "LimiteDescuento_porcentaje" CHECK ("porcentaje" BETWEEN 0 AND 100);

ALTER TABLE "Venta"
  ADD CONSTRAINT "Venta_total" CHECK ("total" = "subtotal" - "descuento" AND "descuento" >= 0 AND "total" >= 0),
  ADD CONSTRAINT "Venta_saldo" CHECK (
    "saldo" >= 0 AND "pagado" >= 0 AND "devuelto" >= 0
    AND "saldo" = CASE WHEN "estado" IN ('COTIZACION', 'ANULADA') THEN 0 ELSE "total" - "devuelto" - "pagado" END
  ),
  ADD CONSTRAINT "Venta_estado_segun_saldo" CHECK (
    ("estado" <> 'PAGADA' OR "saldo" = 0) AND ("estado" <> 'PENDIENTE_PAGO' OR "saldo" > 0)
    AND ("estado" NOT IN ('COTIZACION', 'ANULADA') OR "pagado" = 0)
  );

ALTER TABLE "VentaLinea"
  ADD CONSTRAINT "VentaLinea_cantidades" CHECK (
    "cantidad" > 0 AND "devueltas" BETWEEN 0 AND "cantidad"
    AND "precioUnitario" >= 0 AND "importe" = "cantidad" * "precioUnitario"
  ),
  ADD CONSTRAINT "VentaLinea_producto" CHECK (CASE "tipo"
    WHEN 'LUNA' THEN num_nulls("calidadId", "tipoVision", "ojo", "esfera", "cilindro") = 0
      AND num_nonnulls("articuloId", "servicioId") = 0
    WHEN 'ARTICULO' THEN "articuloId" IS NOT NULL AND num_nonnulls("calidadId", "servicioId") = 0
    ELSE "servicioId" IS NOT NULL AND num_nonnulls("calidadId", "articuloId") = 0
  END);

ALTER TABLE "DevolucionLinea"
  ADD CONSTRAINT "DevolucionLinea_cantidad" CHECK ("cantidad" > 0);

ALTER TABLE "Pago" ADD CONSTRAINT "Pago_monto" CHECK ("monto" <> 0);
ALTER TABLE "MovimientoCaja" ADD CONSTRAINT "MovimientoCaja_monto" CHECK ("monto" > 0);
ALTER TABLE "Caja" ADD CONSTRAINT "Caja_montos" CHECK ("montoInicial" >= 0 AND "montoArqueo" >= 0);
CREATE UNIQUE INDEX "Caja_una_abierta_por_sede" ON "Caja" ("sedeId") WHERE "cerradaEn" IS NULL;

-- El dinero, como el kardex, es de solo inserción.
CREATE FUNCTION caja_inmutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Los pagos y movimientos de caja no se pueden modificar ni borrar';
END;
$$;
CREATE TRIGGER inmutable BEFORE UPDATE OR DELETE OR TRUNCATE ON "Pago"
  FOR EACH STATEMENT EXECUTE FUNCTION caja_inmutable();
CREATE TRIGGER inmutable BEFORE UPDATE OR DELETE OR TRUNCATE ON "MovimientoCaja"
  FOR EACH STATEMENT EXECUTE FUNCTION caja_inmutable();

-- Una caja cerrada no recibe más dinero.
CREATE FUNCTION caja_abierta() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM "Caja" WHERE "id" = NEW."cajaId" AND "cerradaEn" IS NOT NULL) THEN
    RAISE EXCEPTION 'La caja ya está cerrada';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER caja_abierta BEFORE INSERT ON "Pago"
  FOR EACH ROW EXECUTE FUNCTION caja_abierta();
CREATE TRIGGER caja_abierta BEFORE INSERT ON "MovimientoCaja"
  FOR EACH ROW EXECUTE FUNCTION caja_abierta();

-- Al confirmar la transacción, lo pagado de una venta es la suma de sus pagos.
CREATE FUNCTION pagado_segun_pagos() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  venta text := CASE TG_TABLE_NAME WHEN 'Venta' THEN to_jsonb(NEW) ->> 'id' ELSE to_jsonb(NEW) ->> 'ventaId' END;
  registrado numeric;
  suma numeric;
BEGIN
  SELECT "pagado" INTO registrado FROM "Venta" WHERE "id" = venta;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  SELECT coalesce(sum("monto"), 0) INTO suma FROM "Pago" WHERE "ventaId" = venta;
  IF registrado <> suma THEN
    RAISE EXCEPTION 'Lo pagado de la venta % (%) no coincide con sus pagos (%)', venta, registrado, suma;
  END IF;
  RETURN NULL;
END;
$$;
CREATE CONSTRAINT TRIGGER pagado_segun_pagos AFTER INSERT OR UPDATE OF "pagado" ON "Venta"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION pagado_segun_pagos();
CREATE CONSTRAINT TRIGGER pagado_segun_pagos AFTER INSERT ON "Pago"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION pagado_segun_pagos();

-- El stock de los artículos y de sus lotes sigue la misma regla que el de las lunas.
CREATE FUNCTION stock_de_articulo_segun_kardex() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  buscado text := CASE TG_TABLE_NAME
    WHEN 'Articulo' THEN to_jsonb(NEW) ->> 'id'
    ELSE to_jsonb(NEW) ->> 'articuloId'
  END;
  fila "Articulo";
  ultimo int;
BEGIN
  SELECT * INTO fila FROM "Articulo" WHERE "id" = buscado;
  IF NOT FOUND THEN
    RETURN NULL; -- movimiento de una luna
  END IF;
  SELECT "saldo" INTO ultimo FROM "MovimientoInventario"
    WHERE "articuloId" = buscado ORDER BY "numero" DESC LIMIT 1;
  IF fila."stock" <> coalesce(ultimo, 0) THEN
    RAISE EXCEPTION 'El stock del artículo % (%) no coincide con su kardex (%)', buscado, fila."stock", coalesce(ultimo, 0);
  END IF;
  IF fila."porLote" AND fila."stock" <> (
    SELECT coalesce(sum("stock"), 0) FROM "Lote" WHERE "articuloId" = buscado
  ) THEN
    RAISE EXCEPTION 'El stock del artículo % no coincide con la suma de sus lotes', buscado;
  END IF;
  IF EXISTS (
    SELECT 1 FROM "Lote" l WHERE l."articuloId" = buscado AND l."stock" <> (
      SELECT coalesce(sum(m."cantidad"), 0) FROM "MovimientoInventario" m WHERE m."loteId" = l."id"
    )
  ) THEN
    RAISE EXCEPTION 'El stock de un lote del artículo % no coincide con su kardex', buscado;
  END IF;
  RETURN NULL;
END;
$$;
CREATE CONSTRAINT TRIGGER stock_de_articulo_segun_kardex AFTER INSERT OR UPDATE OF "stock", "porLote" ON "Articulo"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION stock_de_articulo_segun_kardex();
CREATE CONSTRAINT TRIGGER stock_de_articulo_segun_kardex AFTER INSERT OR UPDATE OF "stock" ON "Lote"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION stock_de_articulo_segun_kardex();
CREATE CONSTRAINT TRIGGER stock_de_articulo_segun_kardex AFTER INSERT ON "MovimientoInventario"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION stock_de_articulo_segun_kardex();

-- CreateIndex
CREATE INDEX "Articulo_busqueda_idx" ON "Articulo" USING GIN ("busqueda" gin_trgm_ops);

CREATE FUNCTION articulo_busqueda() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW."busqueda" := lower(unaccent(concat_ws(' ',
    NEW."marca", NEW."modelo", NEW."color", NEW."material", NEW."talla", NEW."graduacion", NEW."codigoBarras")));
  RETURN NEW;
END;
$$;
CREATE TRIGGER busqueda BEFORE INSERT OR UPDATE ON "Articulo"
  FOR EACH ROW EXECUTE FUNCTION articulo_busqueda();

-- Auditoría -------------------------------------------------------------------

CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Articulo"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio('busqueda');
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Lote"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Servicio"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "PrecioLuna"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "LimiteDescuento"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "VentaLinea"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Devolucion"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "DevolucionLinea"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "MovimientoCaja"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "OrdenLuna"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "OrdenEvento"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();

-- Descuento máximo por rol; el administrador lo cambia en Ventas > Precios.
SELECT set_config('app.usuario_id', 'sistema', false);
INSERT INTO "LimiteDescuento" ("rol", "porcentaje") VALUES
  ('ADMINISTRADOR', 100), ('VENDEDOR', 10), ('OPTOMETRISTA', 0);
SELECT set_config('app.usuario_id', '', false);

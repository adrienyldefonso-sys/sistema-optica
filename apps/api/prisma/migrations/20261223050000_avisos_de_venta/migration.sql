-- Avisos de lunas vendidas: salen de las órdenes; por usuario solo se guarda
-- hasta cuándo los vio. Lo anterior a esta migración cuenta como visto.
ALTER TABLE "Usuario" ADD COLUMN "avisosVistosHasta" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE INDEX "OrdenTrabajo_creadaEn_idx" ON "OrdenTrabajo"("creadaEn");

-- Marcar avisos como vistos no es un cambio que interese auditar.
DROP TRIGGER auditar ON "Usuario";
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Usuario"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio('intentosFallidos', 'bloqueadoHasta', 'ultimoAcceso', 'avisosVistosHasta');

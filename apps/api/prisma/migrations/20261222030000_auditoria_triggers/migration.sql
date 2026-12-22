-- Auditoría en la base de datos: ningún cambio en las tablas del negocio queda
-- sin registro, venga del módulo que venga.
--
-- El usuario llega en la variable de transacción `app.usuario_id`, que fija
-- PrismaService.transaccion(). Sin ella el cambio se rechaza: así un módulo no
-- puede escribir sin que se sepa quién fue. Los procesos sin usuario (semilla,
-- tareas programadas) usan el valor 'sistema'.
--
-- Para auditar una tabla nueva, en su migración:
--   CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Tabla"
--     FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
-- Los argumentos opcionales son columnas que no interesa auditar.

CREATE FUNCTION auditar_cambio() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  ignoradas text[] := coalesce(TG_ARGV, '{}'); -- TG_ARGV es NULL sin argumentos
  actor text := nullif(current_setting('app.usuario_id', true), '');
  previo jsonb := CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) - ignoradas END;
  nuevo jsonb := CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) - ignoradas END;
  id_fila text := coalesce(nuevo, previo) ->> 'id';
BEGIN
  IF TG_OP = 'UPDATE' THEN
    SELECT jsonb_object_agg(n.key, previo -> n.key), jsonb_object_agg(n.key, n.value)
      INTO previo, nuevo
      FROM jsonb_each(nuevo) AS n
      WHERE n.value IS DISTINCT FROM previo -> n.key;
    IF nuevo IS NULL THEN
      RETURN NULL; -- solo cambiaron columnas ignoradas
    END IF;
  END IF;

  IF actor IS NULL THEN
    RAISE EXCEPTION 'Cambio en "%" sin usuario: escribe dentro de PrismaService.transaccion()', TG_TABLE_NAME;
  END IF;

  -- El hash de la contraseña nunca llega a la bitácora, solo que cambió.
  IF previo ? 'passwordHash' THEN
    previo := jsonb_set(previo, '{passwordHash}', '"[oculto]"');
  END IF;
  IF nuevo ? 'passwordHash' THEN
    nuevo := jsonb_set(nuevo, '{passwordHash}', '"[oculto]"');
  END IF;

  INSERT INTO "Auditoria" ("fecha", "usuarioId", "accion", "entidad", "entidadId", "antes", "despues")
  VALUES (
    clock_timestamp() AT TIME ZONE 'UTC',
    nullif(actor, 'sistema'),
    (CASE TG_OP WHEN 'INSERT' THEN 'CREAR' WHEN 'UPDATE' THEN 'ACTUALIZAR' ELSE 'ELIMINAR' END)::"AccionAuditoria",
    TG_TABLE_NAME,
    id_fila,
    previo,
    nuevo
  );
  RETURN NULL;
END;
$$;

CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Usuario"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio('intentosFallidos', 'bloqueadoHasta', 'ultimoAcceso');
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Sede"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Paciente"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Consulta"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Receta"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "CalidadLuna"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "LunaVariante"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "MovimientoInventario"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Montura"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Venta"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Caja"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Pago"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "Proveedor"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();
CREATE TRIGGER auditar AFTER INSERT OR UPDATE OR DELETE ON "OrdenTrabajo"
  FOR EACH ROW EXECUTE FUNCTION auditar_cambio();

-- La bitácora es de solo inserción.
CREATE FUNCTION auditoria_inmutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'La auditoría no se puede modificar ni borrar';
END;
$$;

CREATE TRIGGER inmutable BEFORE UPDATE OR DELETE OR TRUNCATE ON "Auditoria"
  FOR EACH STATEMENT EXECUTE FUNCTION auditoria_inmutable();

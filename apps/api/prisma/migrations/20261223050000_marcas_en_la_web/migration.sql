-- Marcas de monturas que anuncia la web. Se editan en Página web.
ALTER TABLE "ConfiguracionWeb" ADD COLUMN "marcas" TEXT[] DEFAULT ARRAY['Angelina Bondone', 'Carlos Rossi', 'Carmen Alfaro', 'Fioralba']::TEXT[];

-- Los datos de prueba traían un número ficticio, y la web mandaría allí las citas.
SELECT set_config('app.usuario_id', 'sistema', false);
UPDATE "ConfiguracionWeb" SET "whatsapp" = NULL WHERE "whatsapp" = '+51999000333';
UPDATE "ConfiguracionWeb" SET "telefono" = NULL WHERE "telefono" = '999000333';
SELECT set_config('app.usuario_id', '', false);

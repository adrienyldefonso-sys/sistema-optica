-- Medidas que la óptica maneja en stock, con todas las combinaciones de esfera y
-- cilindro. Solo toca las calidades que siguen con el rango inicial.
SELECT set_config('app.usuario_id', 'sistema', false);
UPDATE "CalidadLuna" c
SET "esferaMin" = -5.5, "esferaMax" = 5.5, "cilindroMin" = r.cilindro
FROM (VALUES
  ('Blue protect', -6),
  ('Fotomatic blue', -4),
  ('Resina antireflex', -4)
) AS r(nombre, cilindro)
WHERE c."nombre" = r.nombre
  AND c."esferaMin" = -4 AND c."esferaMax" = 4 AND c."cilindroMin" = -2;
SELECT set_config('app.usuario_id', '', false);

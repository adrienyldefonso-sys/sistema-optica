#!/bin/sh
# Restaura una copia en una base NUEVA, sin tocar la que está en uso.
#   restaurar.sh /respaldos/aresvision-2027-01-15-020312.dump [base]
set -eu
archivo=${1:?Falta el archivo de la copia}
base=${2:-aresvision_restaurada}

# Falla si la base ya existe: nunca se escribe encima de otra.
createdb "$base"
pg_restore --exit-on-error --no-owner --single-transaction --dbname="$base" "$archivo"

echo "Restaurada en la base «$base»:"
psql --dbname="$base" --no-psqlrc --tuples-only --no-align --field-separator=': ' <<'SQL'
SELECT 'Pacientes', count(*) FROM "Paciente"
UNION ALL SELECT 'Recetas', count(*) FROM "Receta"
UNION ALL SELECT 'Ventas', count(*) FROM "Venta"
UNION ALL SELECT 'Movimientos de stock', count(*) FROM "MovimientoInventario"
UNION ALL SELECT 'Lunas en stock', coalesce(sum("stockActual"), 0) FROM "LunaVariante";
SELECT 'Último cambio registrado', to_char(max("fecha") - interval '5 hours', 'YYYY-MM-DD HH24:MI') FROM "Auditoria";
SQL

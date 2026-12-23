#!/bin/sh
# Copia de seguridad de la base (RNF-09): una al arrancar y luego una por día,
# a las RESPALDO_HORA de Lima. Borra las que pasan de RESPALDO_DIAS.
#   respaldo.sh         queda corriendo; así lo usa docker-compose.app.yml
#   respaldo.sh ahora   hace una copia y termina
# La conexión sale de PGHOST, PGUSER, PGPASSWORD y PGDATABASE.
set -eu
umask 077

carpeta=${RESPALDO_CARPETA:-/respaldos}
dias=${RESPALDO_DIAS:-30}
hora=${RESPALDO_HORA:-02}

copiar() {
  archivo="$carpeta/aresvision-$(TZ=UTC+5 date +%Y-%m-%d-%H%M%S).dump"
  # Con otro nombre hasta comprobarla: una copia a medias no parece una buena.
  if pg_dump --format=custom --no-owner --file="$archivo.parcial" &&
    pg_restore --list "$archivo.parcial" >/dev/null; then
    mv "$archivo.parcial" "$archivo"
    echo "Copia lista: $archivo"
    # Las antiguas se borran solo si hay una nueva.
    find "$carpeta" -name 'aresvision-*.dump' -mtime "+$dias" -delete
  else
    rm -f "$archivo.parcial"
    echo "La copia falló" >&2
    return 1
  fi
}

if [ "${1:-}" = ahora ]; then
  copiar
  exit
fi

# Si una falla se intenta otra vez en 10 minutos; el contenedor queda «unhealthy»
# cuando pasa más de un día sin copia.
copiar || true
trap 'exit 0' TERM INT
while :; do
  sleep 600 &
  wait $!
  hoy=$(TZ=UTC+5 date +%Y-%m-%d)
  [ "$(TZ=UTC+5 date +%H)" -ge "$hora" ] || continue
  set -- "$carpeta/aresvision-$hoy-"*.dump
  [ -e "$1" ] || copiar || true
done

#!/usr/bin/env bash
# Instala o actualiza AresVision con Docker, en un servidor o en una sola PC.
# La primera vez pregunta los datos y crea .env; después solo actualiza.
# En Windows se ejecuta desde Git Bash, con Docker Desktop abierto.
set -euo pipefail
cd "$(dirname "$0")/.."

fallar() { echo "$*" >&2; exit 1; }
docker compose version >/dev/null 2>&1 || fallar "Falta Docker: https://docs.docker.com/get-docker/"
docker info >/dev/null 2>&1 || fallar "Docker está instalado, pero no está abierto o falta permiso para usarlo."

if [ ! -f .env ]; then
  echo "Dominio del servidor, por ejemplo sistema.mioptica.pe."
  read -rp "Déjalo vacío si lo instalas en una sola PC: " dominio
  [[ -z $dominio || $dominio =~ ^[A-Za-z0-9.-]+\.[A-Za-z]+$ ]] ||
    fallar "Escribe solo el dominio, sin https:// ni barras."
  read -rp "Correo del administrador: " correo
  [[ $correo =~ ^[^[:space:]@\'\"]+@[^[:space:]@\'\"]+\.[^[:space:]@\'\"]+$ ]] || fallar "Ese correo no es válido."
  read -rsp "Contraseña del administrador, de 10 caracteres o más: " clave
  echo
  [ "${#clave}" -ge 10 ] || fallar "La contraseña necesita 10 caracteres o más."
  [[ $clave != *\'* ]] || fallar "Usa una contraseña sin comillas simples."

  umask 077
  cat >.env.nuevo <<FIN
POSTGRES_PASSWORD=$(openssl rand -hex 24)
JWT_SECRET=$(openssl rand -hex 32)
ADMIN_NOMBRE=Administrador
ADMIN_EMAIL='$correo'
ADMIN_PASSWORD='$clave'
RESPALDO_HORA=02
RESPALDO_DIAS=30
SITE_URL=${dominio:+https://$dominio}
DOMINIO=$dominio
FIN
  [ -n "$dominio" ] || sed -i.bak 's|^SITE_URL=$|SITE_URL=http://localhost:3000|' .env.nuevo
  rm -f .env.nuevo.bak
  mv .env.nuevo .env
fi

mkdir -p respaldos
archivos=(-f docker-compose.yml -f docker-compose.app.yml)
if grep -q '^DOMINIO=..*' .env; then archivos+=(-f docker-compose.https.yml); fi

# Al actualizar, primero una copia de lo que hay.
if [ -n "$(docker compose "${archivos[@]}" ps --quiet --status running respaldo 2>/dev/null)" ]; then
  docker compose "${archivos[@]}" exec -T respaldo sh /scripts/respaldo.sh ahora
fi
docker compose "${archivos[@]}" up --build --detach --wait --wait-timeout 300 api web respaldo
if grep -q '^DOMINIO=..*' .env; then docker compose "${archivos[@]}" up --detach https; fi

echo
echo "Listo. Abre $(sed -n 's/^SITE_URL=//p' .env)/inicio"

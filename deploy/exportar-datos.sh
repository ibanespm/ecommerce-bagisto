#!/usr/bin/env bash
# Ejecutar en la PC de desarrollo (Git Bash), con Docker encendido:
#   bash deploy/exportar-datos.sh
# Genera deploy/respaldo/ con la base de datos y las imágenes subidas.
# Ese contenido NO va a git: se copia al servidor con scp (ver DESPLIEGUE.md).
set -euo pipefail
cd "$(dirname "$0")/.."

DB_ROOT_PASSWORD=$(grep '^DB_ROOT_PASSWORD=' .env | cut -d= -f2- | tr -d '\r')
DB_DATABASE=$(grep '^DB_DATABASE=' .env | cut -d= -f2- | tr -d '\r')
DB_CONTAINER=$(docker compose ps -q db)
[ -n "$DB_CONTAINER" ] || { echo "La base de datos no está corriendo: docker compose start"; exit 1; }

mkdir -p deploy/respaldo
echo "Exportando base de datos..."
docker exec "$DB_CONTAINER" sh -c "exec mysqldump -uroot -p\"\$MYSQL_ROOT_PASSWORD\" --single-transaction --routines --triggers --no-tablespaces --default-character-set=utf8mb4 $DB_DATABASE" 2>/dev/null \
  | gzip > deploy/respaldo/bagisto.sql.gz

echo "Empaquetando imágenes (productos, categorías, banners, logos)..."
tar -czf deploy/respaldo/storage-public.tar.gz -C backend/storage/app public

ls -lh deploy/respaldo
echo "Listo. Copia la carpeta deploy/respaldo al servidor."

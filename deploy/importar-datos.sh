#!/usr/bin/env bash
# Ejecutar en el SERVIDOR, en la carpeta del proyecto, con los contenedores arriba:
#   bash deploy/importar-datos.sh
# Restaura deploy/respaldo/bagisto.sql.gz y deploy/respaldo/storage-public.tar.gz
# y cambia las URLs de desarrollo (localhost) por los dominios reales.
# ¡Reemplaza la base de datos del servidor! Usar sólo en la primera carga.
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; . ./.env; set +a
DC="docker compose -f docker-compose.prod.yml"

read -r -p "Esto REEMPLAZA la base de datos de producción. ¿Continuar? (escribe SI): " ok
[ "$ok" = "SI" ] || { echo "Cancelado."; exit 1; }

echo "Restaurando base de datos..."
gunzip -c deploy/respaldo/bagisto.sql.gz | $DC exec -T db sh -c "exec mysql -uroot -p\"\$MYSQL_ROOT_PASSWORD\" --default-character-set=utf8mb4 $DB_DATABASE"

echo "Ajustando URLs a los dominios reales..."
$DC exec -T db sh -c "exec mysql -uroot -p\"\$MYSQL_ROOT_PASSWORD\" $DB_DATABASE" <<SQL
UPDATE channels SET hostname = 'https://${TIENDA_DOMINIO}';
UPDATE theme_customization_translations
   SET options = REPLACE(REPLACE(options, 'http://localhost:8000', 'https://${TIENDA_DOMINIO}'), 'http://localhost:3000', 'https://${TIENDA_DOMINIO}');
SQL

echo "Restaurando imágenes..."
tar -xzf deploy/respaldo/storage-public.tar.gz -C backend/storage/app
$DC exec -T app chown -R www-data:www-data storage bootstrap/cache

echo "Reindexando y limpiando cachés..."
$DC exec -T app php artisan indexer:index --mode=full
$DC exec -T app php artisan optimize:clear
$DC exec -T app php artisan optimize
echo "Datos importados."

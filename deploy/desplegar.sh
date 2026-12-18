#!/usr/bin/env bash
# Despliegue y actualización en el SERVIDOR (primera vez y cada vez que haya cambios):
#   git pull && bash deploy/desplegar.sh
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env ] || { echo "Falta .env: cp .env.production.example .env y complétalo"; exit 1; }
set -a; . ./.env; set +a
for v in TIENDA_DOMINIO ADMIN_DOMINIO DB_PASSWORD DB_ROOT_PASSWORD STOREFRONT_KEY NEXTAUTH_SECRET; do
  [ -n "${!v:-}" ] || { echo "Falta $v en .env"; exit 1; }
done
DC="docker compose -f docker-compose.prod.yml"

# .env de Bagisto (sólo la primera vez)
if [ ! -f backend/.env ]; then
  echo "== Creando backend/.env =="
  sed -e "s/__TIENDA_DOMINIO__/${TIENDA_DOMINIO}/g" -e "s/__ADMIN_DOMINIO__/${ADMIN_DOMINIO}/g" \
      -e "s/__DB_DATABASE__/${DB_DATABASE}/g" -e "s/__DB_USERNAME__/${DB_USERNAME}/g" \
      -e "s/__DB_PASSWORD__/${DB_PASSWORD}/g" \
      deploy/backend.env.production > backend/.env
fi

echo "== Backend (Bagisto) =="
$DC build app
$DC up -d db redis app web
$DC exec -T app composer install --no-dev --optimize-autoloader --no-interaction
grep -q '^APP_KEY=base64' backend/.env || $DC exec -T app php artisan key:generate --force
$DC exec -T app php artisan storage:link || true
$DC exec -T app php artisan migrate --force
$DC exec -T app chown -R www-data:www-data storage bootstrap/cache
$DC exec -T app php artisan optimize:clear
$DC exec -T app php artisan optimize
$DC up -d queue scheduler
$DC restart app queue scheduler   # opcache no revisa cambios: reinicio tras actualizar

echo "== Frontend (Next.js) =="
# La compilación consulta la API pública (https://ADMIN_DOMINIO), así que el
# backend debe responder con SSL antes de compilar.
if curl -fsS -o /dev/null "https://${ADMIN_DOMINIO}/up"; then
  $DC up -d --build frontend
  echo "Tienda: https://${TIENDA_DOMINIO}   Admin: https://${ADMIN_DOMINIO}/admin"
else
  echo "AVISO: https://${ADMIN_DOMINIO} aún no responde (¿falta el SSL con certbot o el DNS?)."
  echo "Ejecuta certbot y luego vuelve a correr: bash deploy/desplegar.sh"
fi

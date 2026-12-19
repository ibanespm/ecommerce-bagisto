#!/usr/bin/env bash
# Herramienta única de despliegue de Sumaq (Bagisto + Next.js en Docker).
# Guía completa: deploy/DESPLIEGUE.md
#
#   bash deploy/sumaq.sh <comando> [args]
#
# En el SERVIDOR
#   instalar            (sudo) Prepara Ubuntu: Docker, Nginx, Certbot, firewall,
#                       fail2ban, swap y respaldo diario. Una sola vez.
#   nginx               (sudo) Vuelve a publicar deploy/nginx/sumaq.conf.
#   desplegar           Respalda, construye y levanta todo (primera vez y cada cambio).
#   actualizar          git pull + desplegar.
#   respaldo            Copia de la base de datos y de las imágenes en respaldos/.
#   importar            Carga deploy/respaldo/ (exportado desde la PC). REEMPLAZA la BD.
#   estado              Contenedores y uso de recursos.
#   logs [servicio]     Logs en vivo (app, web, queue, scheduler, frontend, db...).
#   artisan <args>      php artisan dentro del contenedor (como www-data).
#
# En la PC de DESARROLLO (Git Bash, con docker compose encendido)
#   exportar            Genera deploy/respaldo/ con la BD y las imágenes de desarrollo.
set -euo pipefail
cd "$(dirname "$0")/.."
RAIZ="$(pwd)"

DC="docker compose -f docker-compose.prod.yml"
RESPALDOS="$RAIZ/respaldos"
RESPALDO_DIAS="${RESPALDO_DIAS:-14}"   # días que se guardan los respaldos automáticos

info()  { printf '\n\033[1;34m== %s ==\033[0m\n' "$*"; }
error() { printf '\033[1;31mERROR:\033[0m %s\n' "$*" >&2; exit 1; }

cargar_env() {
  [ -f .env ] || error "Falta .env: cp .env.production.example .env y complétalo"
  set -a; . ./.env; set +a
  local v
  for v in TIENDA_DOMINIO ADMIN_DOMINIO DB_DATABASE DB_USERNAME DB_PASSWORD DB_ROOT_PASSWORD STOREFRONT_KEY NEXTAUTH_SECRET; do
    [ -n "${!v:-}" ] || error "Falta $v en .env"
  done
}

requiere_root() { [ "$(id -u)" -eq 0 ] || error "Este comando se ejecuta con sudo"; }

# artisan como www-data: así los cachés y logs no quedan de root
artisan() { $DC exec -T -u www-data app php artisan "$@"; }

permisos() {
  chmod 600 .env
  # backend/.env: dueño el usuario que despliega, legible por PHP (grupo www-data)
  $DC exec -T app sh -c "chown $(id -u):www-data .env && chmod 640 .env \
    && chown -R www-data:www-data storage bootstrap/cache \
    && find storage bootstrap/cache -type d -exec chmod 775 {} + \
    && find storage bootstrap/cache -type f -exec chmod 664 {} +"
}

# ---------------------------------------------------------------- servidor
cmd_instalar() {
  requiere_root
  cargar_env

  info "Paquetes"
  apt-get update
  DEBIAN_FRONTEND=noninteractive apt-get install -y \
    ca-certificates curl gnupg nginx certbot python3-certbot-nginx ufw fail2ban unattended-upgrades

  if ! command -v docker >/dev/null; then
    info "Docker"
    curl -fsSL https://get.docker.com | sh
  fi
  systemctl enable --now docker
  if [ -n "${SUDO_USER:-}" ]; then usermod -aG docker "$SUDO_USER"; fi

  info "Actualizaciones de seguridad automáticas"
  dpkg-reconfigure -f noninteractive unattended-upgrades || true

  info "Firewall (SSH, HTTP, HTTPS) y fail2ban (SSH)"
  ufw allow OpenSSH
  ufw allow 'Nginx Full'
  ufw --force enable
  systemctl enable --now fail2ban

  # Compilar Next con 4 GB de RAM puede quedarse corto: 2 GB de swap de respaldo
  if [ -z "$(swapon --show)" ]; then
    info "Swap de 2 GB"
    fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
    grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  fi

  cmd_nginx

  if [ -n "${SUDO_USER:-}" ]; then
    info "Respaldo diario (03:30) en $RESPALDOS"
    cat > /etc/cron.d/sumaq <<CRON
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
30 3 * * * $SUDO_USER cd "$RAIZ" && bash deploy/sumaq.sh respaldo >> "$RESPALDOS/cron.log" 2>&1
CRON
    chmod 644 /etc/cron.d/sumaq
    install -d -m 700 -o "$SUDO_USER" -g "$SUDO_USER" "$RESPALDOS"
  fi

  echo
  echo "Listo. Cierra la sesión SSH y vuelve a entrar (para usar docker sin sudo). Luego:"
  echo "  1) bash deploy/sumaq.sh desplegar"
  echo "  2) sudo certbot --nginx -d ${TIENDA_DOMINIO} -d www.${TIENDA_DOMINIO} -d ${ADMIN_DOMINIO}"
  echo "  3) bash deploy/sumaq.sh desplegar"
}

cmd_nginx() {
  requiere_root
  cargar_env
  info "Nginx del servidor"
  sed -e "s/TIENDA_DOMINIO/${TIENDA_DOMINIO}/g" -e "s/ADMIN_DOMINIO/${ADMIN_DOMINIO}/g" \
    deploy/nginx/sumaq.conf > /etc/nginx/sites-available/sumaq.conf
  ln -sf /etc/nginx/sites-available/sumaq.conf /etc/nginx/sites-enabled/sumaq.conf
  rm -f /etc/nginx/sites-enabled/default
  # Ocultar la versión de Nginx en todo el servidor
  sed -i 's/^\s*#\s*server_tokens off;/\tserver_tokens off;/' /etc/nginx/nginx.conf
  nginx -t && systemctl reload nginx
}

cmd_desplegar() {
  cargar_env

  if [ ! -f backend/.env ]; then
    info "Creando backend/.env"
    sed -e "s|__TIENDA_DOMINIO__|${TIENDA_DOMINIO}|g" -e "s|__ADMIN_DOMINIO__|${ADMIN_DOMINIO}|g" \
        -e "s|__DB_DATABASE__|${DB_DATABASE}|g" -e "s|__DB_USERNAME__|${DB_USERNAME}|g" \
        -e "s|__DB_PASSWORD__|${DB_PASSWORD}|g" \
        deploy/backend.env.production > backend/.env
  fi

  info "Backend (Bagisto)"
  $DC build app
  $DC up -d db redis app web

  # Contrato: respaldo antes de cualquier cambio en producción
  if $DC exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot -N -e "SELECT 1 FROM information_schema.tables WHERE table_schema=\"$MYSQL_DATABASE\" LIMIT 1"' 2>/dev/null | grep -q 1; then
    cmd_respaldo
  fi

  $DC exec -T app composer install --no-dev --optimize-autoloader --no-interaction
  permisos
  grep -q '^APP_KEY=base64' backend/.env || $DC exec -T app php artisan key:generate --force
  $DC exec -T app php artisan storage:link 2>/dev/null || true
  artisan migrate --force
  artisan optimize:clear
  artisan optimize
  $DC up -d queue scheduler
  # opcache no revisa cambios en producción: reinicio tras actualizar el código
  $DC restart app queue scheduler

  info "Frontend (Next.js)"
  # La compilación consulta la API (https://ADMIN_DOMINIO): el backend debe responder con SSL.
  if curl -fsS -o /dev/null "https://${ADMIN_DOMINIO}/up"; then
    $DC up -d --build frontend
    docker image prune -f >/dev/null   # imágenes viejas del frontend
    echo "Tienda: https://${TIENDA_DOMINIO}   Admin: https://${ADMIN_DOMINIO}/admin"
  else
    echo "AVISO: https://${ADMIN_DOMINIO} aún no responde (¿falta el SSL con certbot o el DNS?)."
    echo "Ejecuta certbot y luego vuelve a correr: bash deploy/sumaq.sh desplegar"
  fi
}

cmd_actualizar() {
  git pull --ff-only
  cmd_desplegar
}

cmd_respaldo() {
  cargar_env
  local destino="$RESPALDOS/$(date +%F_%H%M)"
  info "Respaldo en $destino"
  install -d -m 700 "$RESPALDOS" "$destino"
  $DC exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysqldump -uroot --single-transaction --routines --triggers --no-tablespaces --default-character-set=utf8mb4 "$MYSQL_DATABASE"' \
    | gzip > "$destino/bagisto.sql.gz"
  tar -czf "$destino/storage-public.tar.gz" -C backend/storage/app public
  chmod 600 "$destino"/*
  ls -lh "$destino"
  # Rotación: borrar respaldos de más de RESPALDO_DIAS días
  find "$RESPALDOS" -mindepth 1 -maxdepth 1 -type d -mtime +"$RESPALDO_DIAS" -exec rm -rf {} +
  echo "Recomendado: copiar $RESPALDOS fuera del servidor (otro equipo o almacenamiento)."
}

cmd_importar() {
  cargar_env
  [ -f deploy/respaldo/bagisto.sql.gz ] || error "No existe deploy/respaldo/bagisto.sql.gz (genéralo con 'exportar' en la PC)"
  read -r -p "Esto REEMPLAZA la base de datos de producción. ¿Continuar? (escribe SI): " ok
  [ "$ok" = "SI" ] || { echo "Cancelado."; exit 1; }

  cmd_respaldo

  info "Restaurando base de datos"
  gunzip -c deploy/respaldo/bagisto.sql.gz \
    | $DC exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot --default-character-set=utf8mb4 "$MYSQL_DATABASE"'

  info "Ajustando URLs a los dominios reales"
  $DC exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot "$MYSQL_DATABASE"' <<SQL
UPDATE channels SET hostname = 'https://${TIENDA_DOMINIO}';
UPDATE theme_customization_translations
   SET options = REPLACE(REPLACE(options, 'http://localhost:8000', 'https://${TIENDA_DOMINIO}'), 'http://localhost:3000', 'https://${TIENDA_DOMINIO}');
SQL

  info "Restaurando imágenes"
  [ -f deploy/respaldo/storage-public.tar.gz ] && tar -xzf deploy/respaldo/storage-public.tar.gz -C backend/storage/app
  permisos

  info "Reindexando y limpiando cachés"
  artisan indexer:index --mode=full
  artisan optimize:clear
  artisan optimize
  echo "Datos importados. Puedes borrar deploy/respaldo/ del servidor."
}

cmd_estado() {
  $DC ps
  echo
  docker stats --no-stream --format 'table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}'
  echo
  df -h / | tail -1
}

cmd_logs() { $DC logs -f --tail=200 "$@"; }

# ---------------------------------------------------------------- PC de desarrollo
cmd_exportar() {
  local DEV="docker compose"   # docker-compose.yml (desarrollo)
  [ -n "$($DEV ps -q db)" ] || error "La base de datos no está corriendo: docker compose start"
  local base; base=$(grep '^DB_DATABASE=' .env | cut -d= -f2- | tr -d '\r')
  mkdir -p deploy/respaldo
  info "Exportando base de datos"
  $DEV exec -T db sh -c "MYSQL_PWD=\"\$MYSQL_ROOT_PASSWORD\" exec mysqldump -uroot --single-transaction --routines --triggers --no-tablespaces --default-character-set=utf8mb4 $base" \
    | gzip > deploy/respaldo/bagisto.sql.gz
  info "Empaquetando imágenes (productos, categorías, banners, logos)"
  tar -czf deploy/respaldo/storage-public.tar.gz -C backend/storage/app public
  ls -lh deploy/respaldo
  echo "Listo. Copia la carpeta al servidor:  scp -r deploy/respaldo sumaq@189.12.81.12:~/sumaq/deploy/"
}

ayuda() { awk 'NR>1 && /^#/ { sub(/^# ?/, ""); print; next } NR>1 { exit }' "$0"; }

comando="${1:-ayuda}"; shift || true
case "$comando" in
  instalar|nginx|desplegar|actualizar|respaldo|importar|estado|exportar) "cmd_$comando" ;;
  logs)    cmd_logs "$@" ;;
  artisan) artisan "$@" ;;
  *)       ayuda ;;
esac

#!/usr/bin/env bash
# Preparación del servidor Ubuntu (22.04 / 24.04). Ejecutar UNA vez:
#   sudo bash deploy/instalar-servidor.sh
# Instala Docker, Nginx, Certbot y el firewall, y publica la config de Nginx.
set -euo pipefail
cd "$(dirname "$0")/.."
[ "$(id -u)" -eq 0 ] || { echo "Ejecutar con sudo"; exit 1; }
[ -f .env ] || { echo "Falta .env: cp .env.production.example .env y complétalo"; exit 1; }
set -a; . ./.env; set +a

echo "== Paquetes =="
apt-get update
apt-get install -y ca-certificates curl gnupg nginx certbot python3-certbot-nginx ufw

if ! command -v docker >/dev/null; then
  echo "== Docker =="
  curl -fsSL https://get.docker.com | sh
fi
[ -n "${SUDO_USER:-}" ] && usermod -aG docker "$SUDO_USER" || true

echo "== Firewall (SSH, HTTP, HTTPS) =="
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

echo "== Nginx =="
sed -e "s/TIENDA_DOMINIO/${TIENDA_DOMINIO}/g" -e "s/ADMIN_DOMINIO/${ADMIN_DOMINIO}/g" \
  deploy/nginx/sumaq.conf > /etc/nginx/sites-available/sumaq.conf
ln -sf /etc/nginx/sites-available/sumaq.conf /etc/nginx/sites-enabled/sumaq.conf
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

echo
echo "Listo. Siguientes pasos (ver deploy/DESPLIEGUE.md):"
echo "  1) bash deploy/desplegar.sh"
echo "  2) sudo certbot --nginx -d ${TIENDA_DOMINIO} -d www.${TIENDA_DOMINIO} -d ${ADMIN_DOMINIO}"

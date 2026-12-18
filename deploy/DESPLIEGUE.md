# Despliegue en servidor Ubuntu (Docker + Nginx + HTTPS)

Todo se hace con **un solo script**: `deploy/sumaq.sh`. Ejecútalo sin argumentos para ver
la ayuda. Arquitectura y medidas de seguridad: [docs/ARQUITECTURA.md](../docs/ARQUITECTURA.md).

| Comando | Dónde | Qué hace |
|---|---|---|
| `sudo bash deploy/sumaq.sh instalar` | servidor, 1 vez | Docker, Nginx, Certbot, ufw, fail2ban, swap, actualizaciones automáticas, respaldo diario |
| `bash deploy/sumaq.sh desplegar` | servidor | Respaldo → build → `composer install` → migraciones → cachés → reinicio → tienda |
| `bash deploy/sumaq.sh actualizar` | servidor | `git pull` + `desplegar` |
| `bash deploy/sumaq.sh respaldo` | servidor | BD + imágenes en `respaldos/AAAA-MM-DD_HHMM/` (se borran a los 14 días) |
| `bash deploy/sumaq.sh importar` | servidor, 1 vez | Carga los datos exportados de la PC (**reemplaza la BD**) |
| `bash deploy/sumaq.sh estado` / `logs [servicio]` | servidor | Diagnóstico |
| `bash deploy/sumaq.sh artisan <comando>` | servidor | `php artisan` como www-data |
| `bash deploy/sumaq.sh nginx` | servidor (sudo) | Reinstala la config de Nginx (ver nota en paso 6) |
| `bash deploy/sumaq.sh exportar` | PC (Git Bash) | Exporta BD e imágenes de desarrollo a `deploy/respaldo/` |

## Requisitos

- Ubuntu 22.04 o 24.04, mínimo 2 vCPU y 4 GB de RAM.
- Usuario con `sudo` (no trabajar como root) y acceso SSH por llave.
- DNS tipo A hacia la IP del servidor: `sumaqimport.digital`, `www.sumaqimport.digital` y `admin.sumaqimport.digital`.
- El hosting y el dominio están a nombre del cliente.

## Primera instalación

### 1. En tu PC: exportar los datos

Con Docker encendido (`docker compose start`), en Git Bash:

```bash
bash deploy/sumaq.sh exportar
```

Anota también `APP_KEY=` de `backend/.env` y la storefront key de `frontend/.env.local`.

### 2. En el servidor: código, datos y configuración

```bash
git clone https://github.com/ibanespm/ecommerce-bagisto.git sumaq && cd sumaq
# desde tu PC:  scp -r deploy/respaldo usuario@IP:~/sumaq/deploy/
cp .env.production.example .env
nano .env     # dominios, contraseñas largas, STOREFRONT_KEY, NEXTAUTH_SECRET (openssl rand -base64 32)
```

### 3. Preparar el servidor (una sola vez)

```bash
sudo bash deploy/sumaq.sh instalar
exit          # cerrar SSH y volver a entrar (para usar docker sin sudo)
```

### 4. Backend y datos

```bash
cd sumaq
bash deploy/sumaq.sh desplegar      # crea backend/.env; la tienda se salta hasta tener SSL
nano backend/.env                   # pegar la APP_KEY de desarrollo (los datos cifrados la necesitan)
docker compose -f docker-compose.prod.yml restart app queue scheduler
bash deploy/sumaq.sh importar       # escribe SI
```

### 5. HTTPS

```bash
sudo certbot --nginx -d sumaqimport.digital -d www.sumaqimport.digital -d admin.sumaqimport.digital
```

Certbot instala el certificado, redirige http→https y lo renueva solo (`systemctl list-timers | grep certbot`).

### 6. Tienda

```bash
bash deploy/sumaq.sh desplegar
```

Revisa `https://sumaqimport.digital` y `https://admin.sumaqimport.digital/admin`.

> **Nginx y Certbot**: Certbot modifica `/etc/nginx/sites-available/sumaq.conf`. Si luego
> cambias `deploy/nginx/sumaq.conf`, aplica el cambio editando el archivo del servidor
> (`sudo nano …`, `sudo nginx -t && sudo systemctl reload nginx`). Si usas
> `sudo bash deploy/sumaq.sh nginx`, vuelve a correr el comando de Certbot del paso 5.

## Actualizaciones

```bash
bash deploy/sumaq.sh actualizar
```

Hace respaldo automático antes de tocar nada (requisito del contrato). Los datos (productos,
banners, precios) se editan en el admin de producción: **no** vuelvas a correr `importar`.

## Respaldos y restauración

- Automático: todos los días a las 03:30 (`/etc/cron.d/sumaq`) y antes de cada despliegue.
- Ubicación: `~/sumaq/respaldos/` (permisos 700). Cambiar la retención: `RESPALDO_DIAS=30 bash deploy/sumaq.sh respaldo`.
- **Copiarlos fuera del servidor** (contienen datos personales de clientes, Ley 29733):
  `scp -r usuario@IP:~/sumaq/respaldos ./respaldos-servidor` o un almacenamiento externo cifrado.

Restaurar un respaldo:

```bash
cp respaldos/AAAA-MM-DD_HHMM/* deploy/respaldo/
bash deploy/sumaq.sh importar
```

## Lista de verificación de seguridad

- [ ] `.env` con contraseñas largas y distintas (BD, root de BD, `NEXTAUTH_SECRET`).
- [ ] SSH sólo con llave: en `/etc/ssh/sshd_config` → `PasswordAuthentication no`, `PermitRootLogin no`; `sudo systemctl reload ssh`.
- [ ] Usuario admin de Bagisto con contraseña fuerte; borrar o cambiar el admin de ejemplo.
- [ ] Si la oficina tiene IP fija, restringir `/admin` (bloque `location /admin` en Nginx).
- [ ] `https://admin.sumaqimport.digital/api/graphiql` y `/api/docs` deben dar 404.
- [ ] Límite de la storefront key ≥ 1000/min (Admin → Configuración → Storefront keys).
- [ ] Probar una restauración de respaldo al menos una vez.

## Comandos útiles

```bash
bash deploy/sumaq.sh estado
bash deploy/sumaq.sh logs frontend          # o app, web, queue, scheduler, db
bash deploy/sumaq.sh artisan optimize:clear
bash deploy/sumaq.sh artisan indexer:index --mode=full
docker compose -f docker-compose.prod.yml restart frontend
```

## Pendientes antes de abrir al público

- Configurar el correo SMTP real en el admin (Configuración → Correo).
- Cambiar los datos de contacto, WhatsApp y redes de relleno (Configuración → Temas).
- Quitar los precios especiales y reseñas de prueba.
- Integración de **PayU Perú** (el paquete PayU incluido es PayU India; ver ARQUITECTURA).

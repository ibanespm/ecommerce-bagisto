# Despliegue en servidor Ubuntu (Nginx + HTTPS)

## Arquitectura

```
Internet ──► Nginx del servidor (SSL Let's Encrypt, puertos 80/443)
              ├─ https://midominio.com        ─► 127.0.0.1:3000  Tienda Next.js (contenedor frontend)
              └─ https://admin.midominio.com  ─► 127.0.0.1:8080  Bagisto: admin, API e imágenes
                                                   ├─ web (nginx) ─► app (PHP-FPM)
                                                   ├─ queue (cola: correos, índices)
                                                   ├─ scheduler (tareas programadas)
                                                   ├─ db (MySQL 8, volumen db-data)
                                                   └─ redis
```

- La tienda por defecto de Bagisto (Blade) **no se publica**: en el dominio admin
  sólo responden `/admin`, `/api`, `/storage`, `/cache` y `/payu`; cualquier otra
  ruta redirige (301) a la tienda Next.
- MySQL y Redis no se exponen a internet.

## Qué hay que llevar al servidor

| Qué | Dónde está | Cómo se lleva |
|---|---|---|
| Código (diseño, componentes, Docker, Nginx) | git | `git clone` / `git pull` |
| Productos, categorías, precios, reseñas, banners, menú, contactos, ajustes de la tarjeta | base de datos (Docker) | `deploy/exportar-datos.sh` → `bagisto.sql.gz` |
| Imágenes subidas (productos, categorías, banners, logos) | `backend/storage/app/public` | `deploy/exportar-datos.sh` → `storage-public.tar.gz` |
| Contraseñas y claves | `.env` (no van a git) | se crean en el servidor |

## Requisitos

- Ubuntu 22.04 o 24.04, mínimo 2 vCPU y 4 GB de RAM (compilar Next necesita memoria).
- Dos registros DNS tipo A apuntando a la IP del servidor:
  `midominio.com` (y `www`) y `admin.midominio.com`.

## 1. En tu PC: exportar los datos

Con Docker encendido (`docker compose start`), en Git Bash:

```bash
bash deploy/exportar-datos.sh
```

Copia también la línea `APP_KEY=` de `backend/.env` y la clave de la tienda
(`NEXT_PUBLIC_BAGISTO_STOREFRONT_KEY` de `frontend/.env.local`): se usan en el paso 3.

## 2. En el servidor: código y datos

```bash
git clone <url-del-repositorio> sumaq && cd sumaq
# desde tu PC:  scp -r deploy/respaldo usuario@IP:~/sumaq/deploy/
```

## 3. Configuración

```bash
cp .env.production.example .env
nano .env          # dominios, contraseñas de BD, STOREFRONT_KEY, NEXTAUTH_SECRET (openssl rand -base64 32)
```

## 4. Preparar el servidor (una sola vez)

```bash
sudo bash deploy/instalar-servidor.sh   # Docker, Nginx, Certbot, firewall
# cerrar sesión SSH y volver a entrar (para usar docker sin sudo)
```

## 5. Levantar el backend y cargar los datos

```bash
bash deploy/desplegar.sh         # crea backend/.env; el frontend se salta hasta tener SSL
nano backend/.env                # pegar la APP_KEY de desarrollo
docker compose -f docker-compose.prod.yml restart app queue scheduler
bash deploy/importar-datos.sh    # base de datos + imágenes (escribe SI)
```

## 6. HTTPS

```bash
sudo certbot --nginx -d midominio.com -d www.midominio.com -d admin.midominio.com
```

Certbot agrega el certificado, redirige http→https y lo renueva solo.

## 7. Levantar la tienda

```bash
bash deploy/desplegar.sh
```

Revisa `https://midominio.com` y `https://admin.midominio.com/admin`.

## Actualizaciones

```bash
git pull && bash deploy/desplegar.sh
```

Los datos (productos, banners, etc.) se editan directamente en el admin de producción:
**no** vuelvas a correr `importar-datos.sh`, porque reemplaza la base de datos.

## Comandos útiles

```bash
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f frontend      # o app, web, queue
docker compose -f docker-compose.prod.yml exec app php artisan optimize:clear
# Respaldo de la base de datos
docker compose -f docker-compose.prod.yml exec -T db sh -c 'exec mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" bagisto' | gzip > respaldo-$(date +%F).sql.gz
```

## Pendientes antes de abrir al público

- Configurar el correo SMTP real en el admin (Configuración → Correo).
- Cambiar los datos de contacto, WhatsApp y redes de relleno (Configuración → Temas).
- Quitar los precios especiales y reseñas de prueba.
- Integración de PayU Perú en el checkout de la tienda Next.

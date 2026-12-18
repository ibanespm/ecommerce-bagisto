# Sumaq Import — Tienda online (Bagisto + Next.js)

Tienda en línea con **Bagisto 2.4** (Laravel 12) como backend *headless* (admin + API GraphQL)
y una tienda propia en **Next.js 16**. Todo corre en Docker.

| Documento | Para qué |
|---|---|
| [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) | Cómo está armado el sistema, flujo de una petición, seguridad y rendimiento |
| [deploy/DESPLIEGUE.md](deploy/DESPLIEGUE.md) | Instalar y actualizar el servidor Ubuntu de producción |
| Este README | Desarrollo local y **qué comando correr según lo que cambiaste** |

## Estructura

```
.
├── backend/                 Bagisto (Laravel). Paquetes en backend/packages/Webkul/*
├── frontend/                Tienda Next.js (App Router, Apollo, Redux, HeroUI)
├── docker/
│   ├── php/                 Imagen PHP-FPM 8.3 + configuración dev/prod
│   └── nginx/templates/     Nginx interno del backend (sólo admin, API e imágenes)
├── deploy/
│   ├── sumaq.sh             ÚNICO script de servidor: instalar, desplegar, respaldo, logs...
│   ├── backend.env.production   Plantilla del backend/.env de producción
│   ├── nginx/sumaq.conf     Nginx del servidor (SSL, dominios)
│   └── DESPLIEGUE.md
├── docker-compose.yml       Desarrollo
├── docker-compose.prod.yml  Producción
├── .env.example             Variables de docker-compose (desarrollo)
└── .env.production.example  Variables de docker-compose (producción)
```

## Desarrollo local (Windows + Docker Desktop)

Primera vez:

```bash
cp .env.example .env                       # contraseñas de la BD local
cp backend/.env.example backend/.env       # APP_URL=http://localhost:8000, DB_HOST=db, REDIS_HOST=redis
cp frontend/.env.example frontend/.env.local
docker compose up -d
docker compose exec app composer install
docker compose exec app php artisan bagisto:install   # sólo si la BD está vacía
cd frontend && npm install && npm run dev
```

Día a día:

```bash
docker compose start            # backend: http://localhost:8000/admin
cd frontend && npm run dev      # tienda:  http://localhost:3000
docker compose stop
```

- Correos de prueba: http://localhost:8025 (Mailpit).
- MySQL desde la PC: `127.0.0.1:3307`.
- La tienda también puede correr en Docker: `docker compose --profile frontend up -d`.

## ¿Qué comando corro cuando cambio algo?

### En desarrollo

| Cambiaste… | Comando |
|---|---|
| Código del frontend (`frontend/src`) | Nada: `npm run dev` recarga solo |
| `frontend/.env.local` o `next.config.ts` | Reiniciar `npm run dev` |
| PHP del backend (controladores, paquetes, config) | `docker compose restart app queue` (opcache no revisa archivos, por velocidad en Windows) |
| `backend/.env` o `backend/config/*` | `docker compose exec app php artisan optimize:clear` y luego `docker compose restart app queue` |
| Nueva migración | `docker compose exec app php artisan migrate` |
| `backend/composer.json` | `docker compose exec app composer install` |
| `docker/php/Dockerfile` | `docker compose up -d --build app queue` |
| `docker/nginx/templates/*` | `docker compose restart web` |
| Productos/precios cambiados por SQL directo | `docker compose exec app php artisan indexer:index --mode=full` |

Antes de subir cambios del frontend:

```bash
cd frontend && npm run lint && npm run typecheck && npm run build
```

### En producción (servidor)

Regla general: **`git push` en tu PC y en el servidor `bash deploy/sumaq.sh actualizar`**.
Ese comando hace respaldo, `git pull`, reconstruye, migra, limpia cachés y reinicia lo necesario.
Casos especiales:

| Cambiaste… | Comando en el servidor |
|---|---|
| Cualquier código (frontend o backend) | `bash deploy/sumaq.sh actualizar` |
| `.env` raíz (dominios, `STOREFRONT_KEY`, `NEXTAUTH_SECRET`…) | `bash deploy/sumaq.sh desplegar` (recompila la tienda) |
| `backend/.env` del servidor | `bash deploy/sumaq.sh artisan optimize` y `docker compose -f docker-compose.prod.yml restart app queue scheduler` |
| `deploy/nginx/sumaq.conf` | Editar `/etc/nginx/sites-available/sumaq.conf` y `sudo nginx -t && sudo systemctl reload nginx` (ver DESPLIEGUE.md) |
| `deploy/backend.env.production` | No se reaplica solo: copia las líneas nuevas a `backend/.env` del servidor |
| Productos, banners, precios | Nada: se editan en el admin de producción |

Otros: `bash deploy/sumaq.sh estado`, `bash deploy/sumaq.sh logs frontend`, `bash deploy/sumaq.sh respaldo`.

## Convenciones

- Textos de la tienda, manuales y comunicaciones en español (es-PE).
- La tienda Blade de Bagisto **no se usa** (ver [ARQUITECTURA](docs/ARQUITECTURA.md#la-tienda-por-defecto-de-bagisto)).
- Nunca subir a git: `.env`, `backend/.env`, `frontend/.env.local`, `deploy/respaldo/`, `respaldos/`.
- Antes de cualquier cambio en producción hay respaldo (lo hace `sumaq.sh desplegar` automáticamente).

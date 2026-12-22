# Arquitectura

## Vista general (producción)

```
                         Internet (HTTPS 443)
                                │
                ┌───────────────▼────────────────┐
                │ Nginx del servidor (Ubuntu)     │  SSL Let's Encrypt, HSTS,
                │ ufw: sólo 22, 80, 443           │  límite de intentos de login
                └───────┬─────────────────┬──────┘
 sumaqimport.digital    │                 │   admin.sumaqimport.digital
                        ▼                 ▼
        127.0.0.1:3000 ┌──────────┐   ┌──────────┐ 127.0.0.1:8080
                       │ frontend │   │   web    │ nginx: sólo /admin, /api,
                       │ Next.js  │   │ (nginx)  │ /storage, /cache, /payu,
                       └────┬─────┘   └────┬─────┘ /mercadopago, /up; el resto → 301
                            │              │ FastCGI
       GraphQL (servidor)   │         ┌────▼─────┐   ┌─────────┐ ┌───────────┐
       https://admin…/api ──┘  ─────► │   app    │   │  queue  │ │ scheduler │
       (vía Nginx del host,           │ PHP-FPM  │   │ (cola)  │ │ (cron)    │
        sin salir a internet)         └────┬─────┘   └────┬────┘ └─────┬─────┘
                                           └──────┬───────┴────────────┘
                                  red "datos" (interna, sin internet)
                                     ┌────────────┴──────┐
                                  ┌──▼──┐            ┌───▼───┐
                                  │ db  │ MySQL 8    │ redis │ caché, sesiones de cola
                                  └─────┘            └───────┘
```

| Servicio | Imagen | Función | Usuario |
|---|---|---|---|
| `frontend` | `frontend/Dockerfile` (Node 22, salida *standalone*) | Tienda pública | `next` (no root), sin capacidades |
| `web` | `nginx:1.27-alpine` | Sirve admin, API e imágenes; redirige la tienda Blade a Next | nginx |
| `app` | `docker/php/Dockerfile` (PHP 8.3-FPM) | Laravel/Bagisto | workers `www-data` |
| `queue` | misma que `app` | `queue:work` (correos, índices, importaciones) | `www-data` |
| `scheduler` | misma que `app` | `schedule:work` (tareas programadas) | `www-data` |
| `db` | `mysql:8.0` | Base de datos (volumen `db-data`) | mysql |
| `redis` | `redis:7-alpine` | Caché y cola (volumen `redis-data`, AOF) | redis |

Redes Docker:
- **datos** (`internal: true`): `db`, `redis`, `app`, `queue`, `scheduler`. Sin salida a internet.
- **default**: PHP + `web`. PHP necesita internet (pasarela de pago, SMTP).
- **tienda**: sólo `frontend`. No puede ver la base de datos ni Redis.

## Flujo de una página de la tienda

1. El navegador pide `https://sumaqimport.digital/product/x` → Nginx del host → contenedor `frontend`.
2. Next renderiza en el servidor y consulta `https://admin.sumaqimport.digital/api/graphql` con la
   cabecera `X-STOREFRONT-KEY`. Gracias a `extra_hosts` ese dominio se resuelve al propio
   servidor, así que la consulta no sale a internet.
3. Las respuestas de catálogo se cachean en Next (`revalidate: 60` s, etiquetas `products`,
   `categories`…). Carrito, checkout y cuenta usan `no-store`.
4. Las imágenes vienen de `https://admin.sumaqimport.digital/storage/...` y Next las optimiza
   (`/_next/image`, AVIF/WebP, caché 1 día).
5. Las acciones del navegador (carrito, checkout) van a `/api/graphql` **de Next**
   (`frontend/src/app/api/graphql/route.ts`), que sólo acepta una lista cerrada de
   operaciones y las reenvía a Bagisto agregando la clave. El navegador nunca habla directo
   con la API de Bagisto ni conoce la storefront key.
6. Sesión de clientes: NextAuth (cookie JWT firmada con `NEXTAUTH_SECRET`) que guarda el
   token de cliente de Bagisto.

## La tienda por defecto de Bagisto

Bagisto trae una tienda Blade/Vue (paquete `Webkul/Shop`). **No se publica**: el Nginx
interno (`docker/nginx/templates/default.conf.template`) sólo deja pasar a Laravel
`/admin`, `/api`, `/cache`, `/payu`, `/mercadopago` y `/up`; cualquier otra ruta responde `301` hacia la
tienda Next. Por eso **no consume recursos**: ninguna petición llega a sus controladores
ni vistas, y su caché de páginas está apagada (`RESPONSE_CACHE_ENABLED=false`).

**No se elimina el paquete `Shop`**, aunque no se use como tienda, porque otras partes
dependen de él:
- Los **correos al cliente** (pedido, factura, envío, registro, contraseña…) son clases y
  plantillas del paquete Shop (`Shop/src/Mail`, `shop::emails.*`), y el admin también usa
  algunas (`NewCustomerNotification`).
- El admin usa vistas `shop::` en facturas y en la creación de pedidos desde el admin.
- PayPal referencia vistas de Shop.

Quitarlo rompería correos y facturas a cambio de un ahorro despreciable (sólo el registro
del *service provider*, que con `php artisan optimize` queda cacheado). La alternativa
correcta —ya aplicada— es no exponerlo.

Lo mismo con los métodos de pago que no se usan (PayPal, Stripe, Razorpay, PhonePe):
se desactivan en *Admin → Configuración → Ventas → Métodos de pago*; su costo en
ejecución es nulo si están desactivados.

## Seguridad

| Capa | Medida |
|---|---|
| Servidor | `ufw` (sólo 22/80/443), `fail2ban` para SSH, actualizaciones de seguridad automáticas |
| Nginx del host | HTTPS (Certbot), HSTS, `server_tokens off`, límite de intentos en `/admin/login` y en el login de clientes |
| Docker | Puertos sólo en `127.0.0.1`; BD y Redis en red interna sin internet; `no-new-privileges`; frontend sin root ni capacidades; logs rotados (10 MB × 5) |
| Backend | `APP_DEBUG=false`, cookies `Secure`, sin GraphiQL/Playground/Swagger ni *introspection* en producción, PHP sólo por `index.php` (cualquier otro `.php` → 404), archivos ocultos bloqueados |
| Frontend | Storefront key sólo en el servidor (no en el JavaScript del navegador); proxy GraphQL con lista blanca de operaciones; cabeceras CSP, `X-Frame-Options`, `nosniff` |
| Secretos | `.env` (600) y `backend/.env` (640, grupo www-data) fuera de git |
| Datos | Respaldo diario + respaldo antes de cada despliegue, carpeta `respaldos/` (700), retención 14 días. Contienen datos personales (Ley 29733): copiarlos fuera del servidor de forma segura |

## Rendimiento

- **opcache** sin revalidar archivos en producción (`docker/php/prod.ini`); por eso cada
  despliegue reinicia `app`, `queue` y `scheduler`.
- `php artisan optimize` (config, rutas, eventos y vistas cacheadas).
- Redis para caché y cola; MySQL con `innodb_buffer_pool_size` de 512 MB (`DB_BUFFER_POOL`).
- PHP-FPM: hasta 20 procesos (`docker/php/www-pool.conf`). Con 4 GB de RAM es el máximo
  razonable; súbelo sólo si el servidor crece.
- Next: salida *standalone*, caché de datos con `revalidate`, imágenes optimizadas,
  `/_next/static` con caché de 1 año.
- La API se consulta por la red local del servidor (`extra_hosts`), no por internet.
- **Límite de la storefront key**: todas las consultas de la tienda salen del servidor Next
  con la misma clave, así que su límite por minuto es para toda la tienda. Debe ser alto
  (≥ 1000/min). Revisarlo en *Admin → Configuración → Storefront keys*.

## Configuración por archivo

| Archivo | Qué controla |
|---|---|
| `.env` (raíz) | Dominios, contraseñas de BD, storefront key, secreto de NextAuth |
| `backend/.env` | Laravel/Bagisto (se crea desde `deploy/backend.env.production`) |
| `frontend/.env.local` | Sólo desarrollo; en producción las variables vienen del compose |
| `docker/php/prod.ini`, `www-pool.conf` | PHP y PHP-FPM |
| `docker/nginx/templates/default.conf.template` | Qué rutas del backend son públicas |
| `deploy/nginx/sumaq.conf` | Dominios, SSL, límites, cabeceras |

## Pagos

- **Mercado Pago** (Checkout Pro): paquete propio `backend/packages/Sumaq/MercadoPago`.
  Flujo, configuración y pruebas en `docs/INTEGRACION-MERCADOPAGO.md`. Es adicional al contrato.
- Métodos que traen credenciales de ejemplo (Stripe, Razorpay, PayU India, PhonePe, PayPal) aparecen
  en el checkout mientras estén activos: desactivarlos en el admin.

- **Separa tu pedido por WhatsApp** (`moneytransfer`): crea el pedido *Pendiente* sin cobrar; al recibir el
  dinero se crea la factura en el admin y el pedido pasa a pagado.

## Paquete propio `Sumaq/Tienda`

`backend/packages/Sumaq/Tienda` reúne lo particular de esta tienda, sin tocar Bagisto:

| Pieza | Qué hace |
|---|---|
| `Config/carriers.php`, `Carriers/*` | Envíos `recojo`, `deliverylima` (Lima y Callao) y `provincia` (todos menos Callao). Tarifa fija por pedido (0 = se coordina) y "gratis desde", editables en *Configurar → Ventas → Métodos de envío* |
| `Services/Constancia.php` | Detalle del pedido para la tienda. Referencia firmada `{id}-{hmac}` con `APP_KEY` |
| `GET /api/tienda/pedido/{referencia}` | Datos de la constancia (página `/pedido/{referencia}` de Next) |
| `GET /api/tienda/referencia?pedido=ID` | Entrega la referencia sólo si el token es del carrito o cliente que compró |
| `Resources/views/shop` | Correos de pedido y factura con el detalle (tienen prioridad sobre `Webkul/Shop`) |
| `artisan sumaq:configurar [--simular]` | Carga nombres en español, datos del negocio, categorías, marcas, envíos y pagos. Idempotente: no pisa lo editado en el admin |
| `artisan sumaq:mercadopago` | Valida y guarda el Access Token (se escribe oculto) e indica si la cuenta es de prueba o real |

**Correo opcional:** Bagisto exige un correo por pedido. Si el cliente no lo da, la tienda guarda
`<celular>@sin-correo.invalid` (`frontend/src/lib/peru.ts`); el paquete descarta los envíos a ese dominio y
no se manda a Mercado Pago. DNI/RUC se guarda en el campo `company_name` de la dirección.

**`negocio.json`:** `sumaq:configurar` lee los datos del negocio de `backend/storage/app/negocio.json`, que
no está en git (datos personales). Claves: `tienda, descripcion, titular, ruc, direccion, direccion_corta,
ciudad, telefonos[], correo, correo_pedidos, reemplazar[], horario, mapa, redes{}, separacion,
paginas{envios, contacto}`.

## Pendientes conocidos

- **PayU Perú**: el paquete `backend/packages/Webkul/PayU` que trae Bagisto es **PayU India**
  (`secure.payu.in`). Para PayU Perú (PayU Latam: WebCheckout / API de pagos) hay que
  desarrollar o adaptar el método de pago y conectarlo al checkout de Next.
- Ubigeo: el checkout pide departamento (lista) y distrito (texto libre); no hay lista encadenada
  departamento → provincia → distrito.
- IGV: los precios se muestran como finales; no hay tasa configurada en *Configuraciones → Impuestos*.
- `robots.txt` anuncia `/sitemap.xml`, que la tienda Next aún no genera.
- Webhook de revalidación (`/api/revalidate`) inactivo: requiere `BAGISTO_REVALIDATION_SECRET`.
  Mientras tanto, los cambios del admin se ven en la tienda en ≤ 60 s.

# Integración de Mercado Pago con Bagisto (headless + Next.js)

Guía de cómo se integró Mercado Pago en Sumaq Import, escrita para quien hace su primera
integración de pagos. Explica los conceptos, cómo se conecta un método de pago a Bagisto,
el flujo completo, cómo configurarlo, probarlo y desplegarlo.

> **Alcance:** el contrato pide **PayU Perú**. Mercado Pago es un trabajo **adicional**
> y requiere la aceptación por escrito del cliente antes de activarlo en producción.

---

## 1. Por qué un paquete propio y no una extensión

Existen extensiones de Mercado Pago para Bagisto (Webkul, de pago; `midnightgb/mercadopago` y
`kalezao/bagisto-mercadopago`, gratuitas). Todas están hechas para la **tienda Blade** de
Bagisto (la que trae por defecto):

- toman el carrito de la **sesión del navegador** (`Cart::getCart()`);
- al terminar, redirigen a rutas de la tienda Blade (`shop.checkout.onepage.success`).

Sumaq usa Bagisto **headless**: la tienda es Next.js y habla con Bagisto por GraphQL. El
navegador nunca tiene sesión en el backend y la tienda Blade no se publica (ver
`docs/ARQUITECTURA.md`). Por eso esas extensiones no funcionan sin reescribir justo la parte
importante. El paquete propio es pequeño (unos 5 archivos PHP) y está hecho para este flujo.

---

## 2. Conceptos que necesitas

| Término | Qué es |
|---|---|
| **Checkout Pro** | Producto de Mercado Pago donde el cliente paga **en la página de Mercado Pago** (tarjetas, Yape, etc.). Nosotros nunca vemos datos de tarjeta: menos riesgo y sin requisitos PCI. |
| **Preferencia** | "Orden de cobro" que creamos en Mercado Pago por API: qué se cobra, cuánto, a dónde volver. Responde una URL (`init_point`) a la que mandamos al cliente. |
| **Access Token** | Credencial secreta del vendedor para llamar a la API. Va **sólo en el backend** (admin de Bagisto). Hay uno de prueba y uno de producción. |
| **`external_reference`** | Texto libre que guardamos en la preferencia y vuelve en cada pago. Usamos el **id del carrito** para saber qué carrito se pagó. |
| **`back_urls`** | A dónde vuelve el navegador del cliente al terminar (aprobado, pendiente o fallido). |
| **Webhook** (`notification_url`) | Mercado Pago llama **a nuestro servidor** cuando un pago cambia de estado. Llega aunque el cliente cierre el navegador. |
| **Idempotencia** | Procesar el mismo aviso dos veces da el mismo resultado (no dos pedidos). Imprescindible: el webhook y el retorno del cliente llegan casi a la vez, y Mercado Pago reintenta avisos. |

**Regla de oro:** nunca se crea un pedido "pagado" por lo que diga la URL o el cuerpo del
webhook (se pueden falsificar). Siempre se **consulta el pago en la API** de Mercado Pago con
nuestro Access Token y se compara el monto con el carrito.

---

## 3. Cómo se integra un método de pago en Bagisto

Un método de pago en Bagisto es un paquete Laravel con estas piezas:

1. **Clase del método** que extiende `Webkul\Payment\Payment\Payment`
   (`isAvailable()`, `getTitle()`, `getRedirectUrl()`...).
2. **Registro** en `config('payment_methods')`: código → clase. Bagisto lista ahí los métodos
   disponibles en el checkout.
3. **Campos del admin** en `config('core')` (archivo `system.php`): aparecen en
   *Configuración → Ventas → Métodos de pago* y se guardan en la tabla `core_config`.
   Se leen con `core()->getConfigData('sales.payment_methods.<código>.<campo>')`.
4. **ServiceProvider** que fusiona esa configuración, carga rutas y traducciones; se registra
   en `bootstrap/providers.php`, y su namespace en el `autoload` de `backend/composer.json`.

### La pieza clave en modo headless: `getRedirectUrl()`

La tienda Next confirma la compra con la mutación GraphQL `createCheckoutOrder`. La API de
Bagisto (`vendor/bagisto/bagisto-api/src/State/CheckoutProcessor.php`, método `createOrder`)
hace esto:

```php
if ($redirectUrl = Payment::getRedirectUrl($cart)) {
    // NO crea el pedido: responde redirectUrl para que la tienda envíe al cliente a pagar
    return [... 'redirect' => true, 'redirectUrl' => $redirectUrl ...];
}
// si no hay URL (p. ej. contra entrega) crea el pedido en el acto
```

Así que nuestra clase, en `getRedirectUrl()`, **crea la preferencia** en Mercado Pago y
devuelve su URL. El pedido se crea después, cuando el pago se confirma.

> Ojo: si la clase tuviera métodos `getPaymentUrl()` y `getPaymentData()`, la API tomaría el
> camino de PayU India (formulario POST). Por eso el paquete no los define.

---

## 4. Flujo completo

```
 Cliente          Tienda Next              Bagisto (backend)                 Mercado Pago
    │  Realizar pedido  │                          │                               │
    │──────────────────►│ createCheckoutOrder ────►│ getRedirectUrl():             │
    │                   │                          │   POST /checkout/preferences ►│
    │                   │◄─── redirectUrl ─────────│◄──────── init_point ──────────│
    │◄─ window.location ┤                          │                               │
    │─────────────────────────── paga en Mercado Pago ────────────────────────────►│
    │                   │                          │◄── POST /mercadopago/webhook ─│ (servidor a servidor)
    │                   │                          │    GET /v1/payments/{id} ────►│ verifica
    │                   │                          │    crea pedido + factura      │
    │◄──────────────────────────── redirige a back_url ────────────────────────────│
    │ GET /pago/mercadopago?payment_id=…           │                               │
    │──────────────────►│ GET /mercadopago/confirmar?payment_id=… ►│ (mismo proceso, idempotente)
    │                   │◄── {estado, pedido} ─────│                               │
    │◄─ /pedido/{ref} o /pago/resultado?estado=…   │                               │
```

El pedido lo crea **quien llegue primero** (webhook o retorno); el segundo encuentra el pedido
ya creado. Un candado por carrito (`Cache::lock`, en Redis) evita que ambos lo creen a la vez.

### Estados del pago → efecto en Bagisto

| Estado en Mercado Pago | Qué pasa en Bagisto | Lo que ve el cliente |
|---|---|---|
| `approved` | Pedido **processing** + factura pagada + transacción | `/pedido/{referencia}`: constancia con el detalle de la compra |
| `pending`, `in_process`, `authorized` (p. ej. Yape) | Pedido **pending_payment**, carrito cerrado. Al aprobarse se factura solo | "Tu pedido está registrado, pago pendiente" |
| `rejected`, `cancelled` | Si había pedido pendiente se **cancela** (devuelve stock). Si no, el carrito sigue activo | "El pago no fue aprobado" + volver a intentar |
| `refunded`, `charged_back`, `in_mediation` | Sólo se registra en el log: gestión manual | — |
| Monto o moneda no coinciden con el carrito | **No** se crea pedido; queda en el log para revisión manual | "Estamos revisando tu pago" |

El último caso ocurre si el cliente cambia el carrito en otra pestaña después de abrir Mercado
Pago. Se cobró, pero no se puede saber qué productos quería: hay que contactarlo y, si
corresponde, devolver el dinero desde el panel de Mercado Pago.

---

## 5. Archivos

### Backend: `backend/packages/Sumaq/MercadoPago/`

| Archivo | Para qué |
|---|---|
| `src/Payment/MercadoPago.php` | El método de pago. `getRedirectUrl()` crea la preferencia (una línea por producto más el envío; la suma siempre es el total del carrito y los descuentos se reparten entre los productos) y la guarda en caché 60 min para no duplicarla |
| `src/Services/MercadoPagoClient.php` | Las dos llamadas a la API: crear preferencia y consultar pago (con `Http` de Laravel, sin SDK) |
| `src/Services/PaymentProcessor.php` | Convierte un pago en pedido. Idempotente. Tabla de estados de arriba |
| `src/Http/Controllers/MercadoPagoController.php` | `POST /mercadopago/webhook` (valida firma) y `GET /mercadopago/confirmar` |
| `src/Routes/web.php` | Rutas sin sesión ni CSRF, con límite de 60 peticiones/min |
| `src/Config/payment-methods.php` | Registro del método (`mercadopago`) |
| `src/Config/system.php` | Campos del admin |
| `src/Config/mercadopago.php` | `FRONTEND_URL` (a dónde vuelve el cliente) |
| `src/Providers/MercadoPagoServiceProvider.php` | Une todo lo anterior |

Además:
- `backend/composer.json` (autoload `Sumaq\MercadoPago\`) y `backend/bootstrap/providers.php`.
- `docker/nginx/templates/default.conf.template`: publica `/mercadopago` (el resto de rutas
  de Laravel siguen ocultas).
- `docker-compose.prod.yml`: variable `FRONTEND_URL` para los contenedores PHP.

### Frontend: `frontend/src/`

| Archivo | Para qué |
|---|---|
| `app/(public)/pago/mercadopago/route.ts` | Recibe al cliente que vuelve de Mercado Pago, pide al backend confirmar el pago y redirige |
| `app/(public)/pago/resultado/page.tsx` | Página de pago pendiente / rechazado / cancelado / en revisión |
| `utils/hooks/useCheckout.ts` | Si la API responde `redirectUrl`, envía al cliente a Mercado Pago (sólo a dominios `mercadopago.com[.pe]`) |

> Antes de esta integración, `useCheckout.ts` mostraba "¡Pedido realizado con éxito!" cuando la
> API pedía redirigir, **sin crear pedido** (el número mostrado era el del carrito). Se corrigió.

---

## 6. Configurar Mercado Pago (cuenta del cliente)

La cuenta de Mercado Pago debe ser **del cliente** (a su nombre, igual que el hosting).

1. Entrar a <https://www.mercadopago.com.pe/developers/panel> → **Crear aplicación**.
   - Tipo de pago: *Pagos online*; producto: **Checkout Pro**; plataforma: *No uso plataforma
     de e-commerce* (código propio).
2. En la aplicación → **Credenciales de prueba**: copiar el **Access Token** de prueba.
3. **Cuentas de prueba** (en *Tus integraciones*): crear un usuario **vendedor** y un
   **comprador** de prueba. Los pagos de prueba se hacen con el comprador de prueba
   (en una ventana de incógnito), no con tu cuenta real.
4. **Webhooks** → *Configurar notificaciones*:
   - URL de producción: `https://admin.sumaqimport.digital/mercadopago/webhook`
   - Evento: **Pagos**.
   - Guardar y copiar la **clave secreta** (sirve para validar la firma).
   - El botón *Simular notificación* permite probar que llega (responde `200`).

   Además, cada preferencia ya envía su `notification_url`, así que el webhook funciona aunque
   no se configure aquí; la clave secreta sí sólo se obtiene en este panel.

## 7. Configurar en el admin de Bagisto

*Admin → Configuración → Ventas → Métodos de pago → Mercado Pago*:

| Campo | Valor |
|---|---|
| Estado | Activo |
| Título | `Mercado Pago` (lo ve el cliente) |
| Descripción | p. ej. "Tarjeta de crédito/débito, Yape y más" |
| Access Token | El de prueba (después el de producción) |
| Clave secreta del webhook | La del paso 4. Si se deja vacía no se valida la firma (sigue siendo seguro porque el pago se consulta en la API, pero es mejor llenarla) |
| Nombre en el estado de cuenta | p. ej. `SUMAQIMPORT` (máx. 22) |
| Modo de prueba | **Activo** mientras se prueba |
| Orden | 1 para que salga primero |

**Desactiva en la misma pantalla los métodos que no sirven en Perú** (Stripe, Razorpay, PayU
India, PhonePe, PayPal): hoy aparecen en el checkout porque traen credenciales de ejemplo.

> Si al probar Mercado Pago muestra un error con "Modo de prueba" activo, desactívalo: con las
> credenciales de un **vendedor de prueba** la URL correcta es la normal (`init_point`).

## 8. Probar

### Pruebas automáticas (sin Mercado Pago real)

El flujo se probó en local con respuestas simuladas (`Http::fake`): preferencia, aprobado,
idempotencia, monto distinto, pendiente→aprobado, pendiente→rechazado y rechazado sin pedido.

### En local con Mercado Pago real

Mercado Pago **no acepta `localhost`** en `back_urls` y no puede enviar webhooks a tu PC. En
local el paquete omite el webhook y el retorno automático. Para una prueba completa en local
hace falta un túnel HTTPS (p. ej. `cloudflared tunnel --url http://localhost:3000` y otro para
el `8000`) y poner esas URLs en `FRONTEND_URL` y `APP_URL` de `backend/.env`. Es más simple
**probar directamente en el servidor con credenciales de prueba** antes de publicar.

### Tarjetas de prueba (todas vencen `11/30`)

| Tarjeta | Número | CVV |
|---|---|---|
| Mastercard crédito | 5031 7557 3453 0604 | 123 |
| Visa crédito | 4009 1753 3280 6176 | 123 |
| American Express | 3711 803032 57522 | 1234 |
| Mastercard débito | 5178 7816 2220 2455 | 123 |

El **nombre del titular** decide el resultado: `APRO` aprobado, `CONT` pendiente, `OTHE`
rechazado, `FUND` fondos insuficientes, `SECU` CVV inválido. Documento: `123456789`.
Fuente: <https://www.mercadopago.com.pe/developers/es/docs/checkout-pro/integration-test/test-cards>

### Lista de verificación

- [ ] Mercado Pago aparece en el checkout y los métodos que no se usan no.
- [ ] `APRO` → vuelve a la constancia `/pedido/...`; en el admin el pedido está en *Procesando* con factura y transacción.
- [ ] `CONT` → página "pago pendiente"; pedido en *Pendiente de pago*.
- [ ] `OTHE` → "el pago no fue aprobado"; el carrito sigue con sus productos.
- [ ] "Volver a la tienda" sin pagar → "No se completó el pago"; carrito intacto.
- [ ] *Simular notificación* del panel responde 200.
- [ ] Al cliente le llega el correo del pedido (requiere SMTP configurado).

## 9. Desplegar en producción

```bash
cd ~/sumaq
bash deploy/sumaq.sh actualizar   # git pull + desplegar (que primero hace el respaldo)
```

`desplegar` respalda (lo exige el contrato), corre `composer install` (registra el paquete
nuevo), reconstruye el frontend y recrea los contenedores, que toman la variable
`FRONTEND_URL` y la nueva ruta de Nginx. Comprobar:

```bash
curl -s -X POST "https://admin.sumaqimport.digital/mercadopago/webhook?type=test"   # → ignorado
bash deploy/sumaq.sh logs app     # errores al crear preferencias
```

### Pasar a dinero real

1. En Mercado Pago, con la **cuenta real del negocio**, **Credenciales de producción**. Ojo: las de un
   *usuario de prueba* también empiezan con `APP_USR-`, pero no cobran dinero real.
2. `read -rs T; echo "$T" | bash deploy/sumaq.sh artisan sumaq:mercadopago --stdin` (pegar el Access
   Token y Enter; no se muestra ni queda en el historial): lo valida, lo guarda y dice
   si la cuenta es de prueba o real. También se puede pegar en el admin con **Modo de prueba desactivado**.
3. Una compra real de monto bajo y su devolución desde el panel de Mercado Pago.

## 10. Operación y problemas frecuentes

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| Mercado Pago no aparece en el checkout | Inactivo o sin Access Token | Revisar el admin; `artisan optimize:clear` |
| "No se pudo iniciar el pago con Mercado Pago" | Token inválido o API caída | Log: `Mercado Pago: no se pudo crear la preferencia` |
| Pagó pero no hay pedido | Monto distinto, carrito cerrado o webhook rechazado | Buscar `Mercado Pago:` en `storage/logs/laravel-*.log` (incluye `payment_id`) |
| Webhook responde 401 | Clave secreta equivocada | Copiarla de nuevo del panel |
| Devoluciones | No se sincronizan | Devolver en Mercado Pago y crear el reembolso en Bagisto (*Pedido → Reembolso*) |

Buscar en los logs desde el servidor:

```bash
docker compose -f docker-compose.prod.yml exec app sh -c 'grep -h "Mercado Pago" storage/logs/laravel-*.log | tail'
```

## 11. Seguridad

- El Access Token y la clave del webhook viven en la base de datos (admin), nunca en el
  frontend ni en git.
- El pedido sólo se crea tras consultar el pago en la API y comparar monto y moneda.
- Webhook con firma HMAC-SHA256 (`x-signature`), rutas con límite de peticiones.
- La tienda sólo redirige a dominios de Mercado Pago (evita redirecciones abiertas).
- Los pagos con tarjeta ocurren en Mercado Pago: la tienda no toca datos de tarjeta.

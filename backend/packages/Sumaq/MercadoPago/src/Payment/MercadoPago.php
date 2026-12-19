<?php

namespace Sumaq\MercadoPago\Payment;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Sumaq\MercadoPago\Services\MercadoPagoClient;
use Webkul\Checkout\Facades\Cart;
use Webkul\Payment\Payment\Payment;

/**
 * Método de pago "mercadopago" (Checkout Pro).
 *
 * Cómo encaja en Bagisto headless:
 *  1. La tienda Next llama a la mutación GraphQL createCheckoutOrder.
 *  2. La API de Bagisto llama a Payment::getRedirectUrl($cart) → getRedirectUrl() de aquí.
 *  3. Si devolvemos una URL, la API NO crea el pedido: responde redirectUrl y la tienda
 *     manda al cliente a Mercado Pago.
 *  4. El pedido se crea después, cuando Mercado Pago confirma el pago
 *     (ver Services\PaymentProcessor).
 *
 * Importante: no definir métodos getPaymentUrl()/getPaymentData(): la API de Bagisto
 * los usa para el flujo de PayU India (formulario POST) y tomaría otro camino.
 */
class MercadoPago extends Payment
{
    protected $code = 'mercadopago';

    public function isAvailable()
    {
        return parent::isAvailable() && filled($this->getConfigData('access_token'));
    }

    public function getTitle()
    {
        return $this->getConfigData('title') ?: 'Mercado Pago';
    }

    public function getDescription()
    {
        return $this->getConfigData('description') ?: '';
    }

    public function getImage()
    {
        return null;
    }

    public function isSandbox(): bool
    {
        return (bool) $this->getConfigData('sandbox');
    }

    /**
     * Crea (o reutiliza) la preferencia de Mercado Pago del carrito y devuelve la URL
     * de pago. La API la llama al guardar el método y al crear el pedido: la caché
     * evita crear dos preferencias si el carrito no cambió entre ambos pasos.
     */
    public function getRedirectUrl()
    {
        $cart = Cart::getCart();

        if (! $cart) {
            return null;
        }

        $total = number_format((float) $cart->grand_total, 2, '.', '');

        // Si cambia el total o los productos, se crea otra preferencia.
        $cacheKey = sprintf(
            'mercadopago:preferencia:%d:%s:%s',
            $cart->id,
            $total,
            md5($cart->items->map(fn ($item) => $item->id.'x'.$item->quantity)->implode(','))
        );

        return Cache::remember($cacheKey, now()->addMinutes(config('mercadopago.preference_ttl')), function () use ($cart, $total) {
            try {
                $preference = app(MercadoPagoClient::class)->createPreference(
                    $this->buildPreference($cart, (float) $total),
                    (string) Str::uuid()
                );
            } catch (\Throwable $e) {
                Log::error('Mercado Pago: no se pudo crear la preferencia', [
                    'cart_id' => $cart->id,
                    'error' => $e->getMessage(),
                ]);

                throw new \RuntimeException(trans('mercadopago::app.errors.preference'), 0, $e);
            }

            return $this->isSandbox()
                ? ($preference['sandbox_init_point'] ?? $preference['init_point'])
                : $preference['init_point'];
        });
    }

    /**
     * Cuerpo de la preferencia. Se cobra el total del carrito como un único ítem:
     * así el monto coincide siempre (envío, IGV y descuentos incluidos).
     */
    protected function buildPreference($cart, float $total): array
    {
        $frontendUrl = config('mercadopago.frontend_url');
        $returnUrl = $frontendUrl.'/pago/mercadopago';

        $names = $cart->items->pluck('name')->filter()->implode(', ');

        $preference = [
            'items' => [[
                'id' => 'carrito-'.$cart->id,
                'title' => Str::limit('Pedido '.core()->getCurrentChannel()->name.': '.$names, 250),
                'quantity' => 1,
                'unit_price' => $total,
                'currency_id' => $cart->cart_currency_code,
            ]],
            'payer' => array_filter([
                'email' => $cart->customer_email,
                'name' => $cart->customer_first_name,
                'surname' => $cart->customer_last_name,
            ]),
            // Así sabemos qué carrito pagó: vuelve en el pago consultado por API.
            'external_reference' => (string) $cart->id,
            'metadata' => ['cart_id' => $cart->id],
            'back_urls' => [
                'success' => $returnUrl,
                'pending' => $returnUrl,
                'failure' => $returnUrl,
            ],
        ];

        // Mercado Pago no acepta localhost: en desarrollo se omite el retorno automático
        // y el webhook (para probarlos en local, ver docs/INTEGRACION-MERCADOPAGO.md).
        if ($this->isPublicUrl($frontendUrl)) {
            $preference['auto_return'] = 'approved';
        }

        $webhookUrl = route('mercadopago.webhook');

        if ($this->isPublicUrl($webhookUrl)) {
            $preference['notification_url'] = $webhookUrl;
        }

        if ($descriptor = $this->getConfigData('statement_descriptor')) {
            $preference['statement_descriptor'] = Str::limit($descriptor, 22, '');
        }

        return $preference;
    }

    protected function isPublicUrl(string $url): bool
    {
        $host = parse_url($url, PHP_URL_HOST);

        return str_starts_with($url, 'https://')
            && ! in_array($host, ['localhost', '127.0.0.1'], true);
    }
}

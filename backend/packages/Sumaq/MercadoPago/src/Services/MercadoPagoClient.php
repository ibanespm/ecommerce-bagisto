<?php

namespace Sumaq\MercadoPago\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;

/**
 * Cliente mínimo de la API REST de Mercado Pago (sin SDK: sólo dos llamadas).
 *
 * Documentación: https://www.mercadopago.com.pe/developers/es/reference
 */
class MercadoPagoClient
{
    /**
     * Crea una preferencia de Checkout Pro. Devuelve la respuesta completa
     * (id, init_point, sandbox_init_point...).
     *
     * @throws \Illuminate\Http\Client\RequestException
     */
    public function createPreference(array $preference, string $idempotencyKey): array
    {
        return $this->request()
            ->withHeaders(['X-Idempotency-Key' => $idempotencyKey])
            ->post('/checkout/preferences', $preference)
            ->throw()
            ->json();
    }

    /**
     * Consulta un pago. Es la fuente de verdad: nunca se confía en los
     * parámetros que llegan por la URL de retorno ni en el cuerpo del webhook.
     *
     * @throws \Illuminate\Http\Client\RequestException
     */
    public function getPayment(string $paymentId): array
    {
        return $this->request()
            ->get('/v1/payments/'.rawurlencode($paymentId))
            ->throw()
            ->json();
    }

    protected function request(): PendingRequest
    {
        return Http::baseUrl(config('mercadopago.api_url'))
            ->withToken((string) core()->getConfigData('sales.payment_methods.mercadopago.access_token'))
            ->acceptJson()
            ->asJson()
            ->connectTimeout(5)
            ->timeout(15)
            ->retry(2, 300, throw: false);
    }
}

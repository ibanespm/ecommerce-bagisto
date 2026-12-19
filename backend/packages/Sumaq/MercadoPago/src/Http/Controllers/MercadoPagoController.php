<?php

namespace Sumaq\MercadoPago\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Log;
use Sumaq\MercadoPago\Services\PaymentProcessor;

class MercadoPagoController extends Controller
{
    public function __construct(protected PaymentProcessor $processor) {}

    /**
     * POST /mercadopago/webhook — aviso de Mercado Pago (servidor a servidor).
     *
     * Responder 200 confirma la recepción. Cualquier otro código hace que Mercado Pago
     * reintente más tarde, así que sólo se devuelve error si conviene reintentar.
     */
    public function webhook(Request $request): Response
    {
        // Formato actual: ?data.id=123&type=payment (PHP convierte "data.id" en "data_id")
        // Formato antiguo (IPN): ?id=123&topic=payment
        $type = $request->query('type') ?? $request->input('type') ?? $request->query('topic');
        $paymentId = (string) ($request->query('data_id') ?? $request->input('data.id') ?? $request->query('id') ?? '');

        if ($type !== 'payment' || ! ctype_digit($paymentId)) {
            return response('ignorado', 200);
        }

        if (! $this->hasValidSignature($request)) {
            Log::warning('Mercado Pago: webhook con firma inválida', ['payment_id' => $paymentId]);

            return response('firma inválida', 401);
        }

        try {
            $this->processor->process($paymentId);
        } catch (\Throwable $e) {
            report($e);

            return response('error', 500);
        }

        return response('ok', 200);
    }

    /**
     * GET /mercadopago/confirmar?payment_id=123 — la llama el servidor Next cuando el
     * cliente vuelve de Mercado Pago. No necesita sesión: el estado se lee de la API.
     */
    public function confirm(Request $request): JsonResponse
    {
        $paymentId = (string) $request->query('payment_id', '');

        if (! ctype_digit($paymentId)) {
            return response()->json(['estado' => PaymentProcessor::RECHAZADO, 'pedido' => null], 422);
        }

        try {
            return response()->json($this->processor->process($paymentId));
        } catch (\Throwable $e) {
            report($e);

            return response()->json(['estado' => 'error', 'pedido' => null], 502);
        }
    }

    /**
     * Firma del webhook (cabecera x-signature: "ts=...,v1=...").
     * v1 = HMAC-SHA256 del texto "id:{data.id};request-id:{x-request-id};ts:{ts};"
     * con la clave secreta del webhook. Si no hay clave configurada no se valida
     * (igual es seguro: el pago siempre se vuelve a consultar en la API).
     */
    protected function hasValidSignature(Request $request): bool
    {
        $secret = (string) core()->getConfigData('sales.payment_methods.mercadopago.webhook_secret');

        if ($secret === '') {
            return true;
        }

        $parts = [];

        foreach (explode(',', (string) $request->header('x-signature')) as $part) {
            [$key, $value] = array_pad(explode('=', trim($part), 2), 2, null);
            $parts[$key] = $value;
        }

        if (empty($parts['ts']) || empty($parts['v1'])) {
            return false;
        }

        $manifest = '';

        if ($dataId = $request->query('data_id')) {
            $manifest .= 'id:'.strtolower((string) $dataId).';';
        }

        if ($requestId = $request->header('x-request-id')) {
            $manifest .= 'request-id:'.$requestId.';';
        }

        $manifest .= 'ts:'.$parts['ts'].';';

        return hash_equals(hash_hmac('sha256', $manifest, $secret), (string) $parts['v1']);
    }
}

<?php

namespace Sumaq\MercadoPago\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Sumaq\Tienda\Services\Constancia;
use Webkul\Checkout\Facades\Cart;
use Webkul\Checkout\Repositories\CartRepository;
use Webkul\Sales\Models\Order;
use Webkul\Sales\Repositories\InvoiceRepository;
use Webkul\Sales\Repositories\OrderRepository;
use Webkul\Sales\Repositories\OrderTransactionRepository;
use Webkul\Sales\Transformers\OrderResource;

/**
 * Convierte un pago de Mercado Pago en un pedido de Bagisto.
 *
 * Lo llaman dos caminos que pueden llegar en cualquier orden, o a la vez:
 *  - el webhook (Mercado Pago avisa al servidor), y
 *  - el retorno del cliente a la tienda (/pago/mercadopago → /mercadopago/confirmar).
 * Por eso es idempotente: un candado por carrito y "si el pedido ya existe, no se crea otro".
 *
 * Estados del pago (GET /v1/payments/{id}) → efecto en Bagisto:
 *  approved                          → pedido "processing" + factura + transacción
 *  pending / in_process / authorized → pedido "pending_payment" (p. ej. Yape o pago en efectivo)
 *  rejected / cancelled              → si había pedido pendiente, se cancela; si no, el
 *                                      carrito sigue activo y el cliente puede reintentar
 *  refunded / charged_back / in_mediation → sólo se registra en el log (gestión manual)
 */
class PaymentProcessor
{
    public const APROBADO = 'aprobado';

    public const PENDIENTE = 'pendiente';

    public const RECHAZADO = 'rechazado';

    /** Se cobró, pero el pedido no se pudo crear solo (revisar a mano). */
    public const REVISION = 'revision';

    protected const PAID = ['approved'];

    protected const WAITING = ['pending', 'in_process', 'authorized'];

    protected const FAILED = ['rejected', 'cancelled'];

    public function __construct(
        protected MercadoPagoClient $client,
        protected CartRepository $cartRepository,
        protected OrderRepository $orderRepository,
        protected InvoiceRepository $invoiceRepository,
        protected OrderTransactionRepository $orderTransactionRepository,
    ) {}

    /**
     * @return array{estado: string, pedido: string|null, referencia: string|null}
     */
    public function process(string $paymentId): array
    {
        $payment = $this->client->getPayment($paymentId);

        $cartId = (int) ($payment['external_reference'] ?? 0);

        if (! $cartId) {
            Log::warning('Mercado Pago: pago sin external_reference', ['payment_id' => $paymentId]);

            return $this->result(self::REVISION);
        }

        return Cache::lock('mercadopago:carrito:'.$cartId, 60)
            ->block(20, fn () => $this->apply($payment, $cartId));
    }

    protected function apply(array $payment, int $cartId): array
    {
        $status = (string) ($payment['status'] ?? '');

        $order = $this->orderRepository->findOneWhere(['cart_id' => $cartId]);

        if (in_array($status, [...self::PAID, ...self::WAITING], true)) {
            $order ??= $this->createOrder($payment, $cartId);

            if (! $order) {
                return $this->result(self::REVISION);
            }

            if (in_array($status, self::PAID, true)) {
                $this->markAsPaid($order, $payment);

                return $this->result(self::APROBADO, $order);
            }

            return $this->result(self::PENDIENTE, $order);
        }

        if (in_array($status, self::FAILED, true)) {
            if ($order && $order->status === Order::STATUS_PENDING_PAYMENT) {
                $this->orderRepository->cancel($order);
            }

            return $this->result(self::RECHAZADO);
        }

        // refunded, charged_back, in_mediation: el dinero ya no está o está en disputa.
        Log::warning('Mercado Pago: pago en estado que requiere revisión manual', [
            'payment_id' => $payment['id'] ?? null,
            'status' => $status,
            'order_id' => $order?->id,
        ]);

        return $this->result(self::REVISION, $order);
    }

    /**
     * Crea el pedido desde el carrito, después de comprobar que el pago cubre
     * exactamente su total. Devuelve null si no se puede (queda en el log).
     */
    protected function createOrder(array $payment, int $cartId): ?Order
    {
        $cart = $this->cartRepository->find($cartId);

        if (! $cart || ! $cart->is_active) {
            Log::warning('Mercado Pago: el carrito pagado no existe o ya no está activo', [
                'payment_id' => $payment['id'] ?? null,
                'cart_id' => $cartId,
            ]);

            return null;
        }

        Cart::setCart($cart);
        Cart::collectTotals();
        $cart = Cart::getCart();

        $expected = round((float) $cart->grand_total, 2);
        $paid = round((float) ($payment['transaction_amount'] ?? 0), 2);

        if (
            $cart->payment?->method !== 'mercadopago'
            || ($payment['currency_id'] ?? null) !== $cart->cart_currency_code
            || abs($expected - $paid) > 0.009
        ) {
            // Ej.: el cliente cambió el carrito en otra pestaña después de abrir Mercado Pago.
            Log::warning('Mercado Pago: el pago no coincide con el carrito; no se crea el pedido', [
                'payment_id' => $payment['id'] ?? null,
                'cart_id' => $cartId,
                'metodo' => $cart->payment?->method,
                'esperado' => $expected.' '.$cart->cart_currency_code,
                'pagado' => $paid.' '.($payment['currency_id'] ?? '?'),
            ]);

            return null;
        }

        return DB::transaction(function () use ($cart, $payment) {
            $data = (new OrderResource($cart))->jsonSerialize();

            $data['payment']['additional'] = [
                'mercadopago_payment_id' => (string) ($payment['id'] ?? ''),
                'mercadopago_medio' => (string) ($payment['payment_method_id'] ?? ''),
                'mercadopago_tipo' => (string) ($payment['payment_type_id'] ?? ''),
            ];

            $order = $this->orderRepository->create($data);

            $this->orderRepository->update(['status' => Order::STATUS_PENDING_PAYMENT], $order->id);

            Cart::deActivateCart();

            return $this->orderRepository->find($order->id);
        });
    }

    /**
     * Factura el pedido y registra la transacción (una sola vez por pago).
     */
    protected function markAsPaid(Order $order, array $payment): void
    {
        $paymentId = (string) $payment['id'];

        if ($this->orderTransactionRepository->findOneWhere(['transaction_id' => $paymentId])) {
            return;
        }

        $invoice = null;

        if ($order->canInvoice()) {
            $items = [];

            foreach ($order->items as $item) {
                $items[$item->id] = $item->qty_to_invoice;
            }

            // Crea la factura "pagada" y pasa el pedido a "processing".
            $invoice = $this->invoiceRepository->create([
                'order_id' => $order->id,
                'invoice' => ['items' => $items],
            ]);
        } else {
            $this->orderRepository->updateOrderStatus($order);
        }

        $this->orderTransactionRepository->create([
            'transaction_id' => $paymentId,
            'status' => $payment['status'],
            'type' => $payment['payment_type_id'] ?? 'mercadopago',
            'payment_method' => 'mercadopago',
            'order_id' => $order->id,
            'invoice_id' => $invoice?->id,
            'amount' => $payment['transaction_amount'] ?? $order->grand_total,
            'data' => json_encode([
                'id' => $payment['id'],
                'status' => $payment['status'],
                'status_detail' => $payment['status_detail'] ?? null,
                'payment_method_id' => $payment['payment_method_id'] ?? null,
                'payment_type_id' => $payment['payment_type_id'] ?? null,
                'date_approved' => $payment['date_approved'] ?? null,
            ]),
        ]);
    }

    protected function result(string $estado, ?Order $order = null): array
    {
        return [
            'estado' => $estado,
            'pedido' => $order ? (string) ($order->increment_id ?: $order->id) : null,
            // Abre la constancia en la tienda: /pedido/{referencia}
            'referencia' => $order ? app(Constancia::class)->referencia($order->id) : null,
        ];
    }
}

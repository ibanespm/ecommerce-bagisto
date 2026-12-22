<?php

namespace Sumaq\Tienda\Services;

use Laravel\Sanctum\PersonalAccessToken;
use Webkul\BagistoApi\Repositories\GuestCartTokensRepository;
use Webkul\Customer\Models\Customer;
use Webkul\Sales\Models\Order;

/**
 * Constancia de pedido: el detalle de la compra que ve el cliente en la tienda.
 *
 * Se abre con una referencia firmada ("12-<hmac>"), así un invitado puede verla sin
 * iniciar sesión y nadie puede abrir la de otro cambiando el número.
 */
class Constancia
{
    public function referencia(int $orderId): string
    {
        return $orderId.'-'.substr(hash_hmac('sha256', 'constancia:'.$orderId, (string) config('app.key')), 0, 32);
    }

    public function url(int $orderId): string
    {
        return rtrim((string) config('mercadopago.frontend_url'), '/').'/pedido/'.$this->referencia($orderId);
    }

    public function buscar(string $referencia): ?Order
    {
        $id = (int) strtok($referencia, '-');

        if ($id < 1 || ! hash_equals($this->referencia($id), $referencia)) {
            return null;
        }

        return Order::with(['items', 'addresses', 'payment'])->find($id);
    }

    /** ¿El token (de carrito de invitado o de cliente) es de quien hizo el pedido? */
    public function perteneceA(Order $order, string $token): bool
    {
        $invitado = app(GuestCartTokensRepository::class)->findByToken($token);

        if ($invitado) {
            return (int) $invitado->cart_id === (int) $order->cart_id;
        }

        if (! $order->customer_id) {
            return false;
        }

        $cliente = Customer::where('token', $token)->first() ?? PersonalAccessToken::findToken($token)?->tokenable;

        return $cliente instanceof Customer && (int) $cliente->id === (int) $order->customer_id;
    }

    public function datos(Order $order): array
    {
        $entrega = $order->shipping_address ?? $order->billing_address;
        $pago = $order->payment;
        $extra = (array) ($pago?->additional ?? []);

        return [
            'numero' => (string) $order->increment_id,
            'fecha' => $order->created_at->copy()->timezone('America/Lima')->format('d/m/Y H:i'),
            'estado' => $order->status,
            'pagado' => (float) $order->base_grand_total_invoiced >= (float) $order->base_grand_total && (float) $order->base_grand_total > 0,
            'moneda' => $order->order_currency_code,
            'cliente' => [
                'nombre' => trim(($order->billing_address?->first_name ?? '').' '.($order->billing_address?->last_name ?? '')),
                'documento' => $order->billing_address?->company_name,
                'telefono' => $order->billing_address?->phone,
                'correo' => self::sinCorreo($order->customer_email) ? null : $order->customer_email,
            ],
            'entrega' => [
                // Bagisto guarda "envío - método"; aquí ambos se llaman igual.
                'metodo' => collect(explode(' - ', (string) $order->shipping_title))->unique()->implode(' - '),
                'detalle' => $order->shipping_description,
                'nombre' => trim(($entrega?->first_name ?? '').' '.($entrega?->last_name ?? '')),
                'direccion' => collect([$entrega?->address, $entrega?->city, $entrega?->state])->filter()->implode(', '),
                'telefono' => $entrega?->phone,
            ],
            'pago' => [
                'metodo' => core()->getConfigData('sales.payment_methods.'.$pago?->method.'.title') ?: $pago?->method_title,
                'operacion' => $extra['mercadopago_payment_id'] ?? null,
            ],
            'items' => $order->items->map(fn ($item) => [
                'nombre' => $item->name,
                'sku' => $item->sku,
                'cantidad' => (int) $item->qty_ordered,
                'precio' => (float) $item->price_incl_tax ?: (float) $item->price,
                'total' => (float) $item->total_incl_tax ?: (float) $item->total + (float) $item->tax_amount,
            ])->values()->all(),
            'subtotal' => (float) $order->sub_total,
            'envio' => (float) $order->shipping_amount,
            'impuesto' => (float) $order->tax_amount,
            'descuento' => (float) $order->discount_amount,
            'total' => (float) $order->grand_total,
            'negocio' => self::negocio(),
        ];
    }

    /** Datos del negocio (Configuración → Ventas → Configuración de envío → Origen). */
    public static function negocio(): array
    {
        $origen = fn (string $campo) => core()->getConfigData('sales.shipping.origin.'.$campo);

        return [
            'nombre' => core()->getCurrentChannel()->name,
            'titular' => $origen('store_name'),
            'ruc' => $origen('vat_number'),
            'direccion' => collect([$origen('address'), $origen('city')])->filter()->implode(', '),
            'telefono' => $origen('contact'),
            'correo' => core()->getContactEmailDetails()['email'],
        ];
    }

    /** Pedidos sin correo: la tienda guarda <teléfono>@sin-correo.invalid (dominio que no existe). */
    public static function sinCorreo(?string $correo): bool
    {
        return ! $correo || str_ends_with(strtolower($correo), '@sin-correo.invalid');
    }
}

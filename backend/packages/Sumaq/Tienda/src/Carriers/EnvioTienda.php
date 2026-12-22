<?php

namespace Sumaq\Tienda\Carriers;

use Illuminate\Support\Str;
use Webkul\Checkout\Facades\Cart;
use Webkul\Checkout\Models\CartShippingRate;
use Webkul\Shipping\Carriers\AbstractShipping;

/**
 * Base de los envíos propios: tarifa fija por pedido (puede ser 0) y gratis desde un monto.
 */
abstract class EnvioTienda extends AbstractShipping
{
    /**
     * @return CartShippingRate|false
     */
    public function calculate()
    {
        $cart = Cart::getCart();

        if (! $cart || ! $this->isAvailable() || ! $this->llegaA($this->departamento($cart))) {
            return false;
        }

        $tarifa = max(0, (float) $this->getConfigData('tarifa'));
        $gratisDesde = (float) $this->getConfigData('gratis_desde');
        $descripcion = $this->getConfigData('description');

        if ($gratisDesde > 0 && (float) $cart->base_sub_total >= $gratisDesde) {
            $tarifa = 0;
            $descripcion = trans('tienda::app.envios.gratis-por-monto', ['monto' => number_format($gratisDesde, 0, '.', ',')]);
        }

        $rate = new CartShippingRate;
        $rate->carrier = $this->getCode();
        $rate->carrier_title = $this->getConfigData('title');
        $rate->method = $this->getMethod();
        $rate->method_title = $this->getConfigData('title');
        $rate->method_description = $descripcion;
        $rate->price = core()->convertPrice($tarifa);
        $rate->base_price = $tarifa;

        return $rate;
    }

    /** ¿Este envío atiende el departamento? (en minúsculas y sin tildes) */
    protected function llegaA(string $departamento): bool
    {
        return true;
    }

    protected function departamento($cart): string
    {
        return Str::lower(Str::ascii(trim((string) $cart->shipping_address?->state)));
    }
}

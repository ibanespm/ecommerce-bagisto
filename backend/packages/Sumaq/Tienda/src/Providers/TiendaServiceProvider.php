<?php

namespace Sumaq\Tienda\Providers;

use Illuminate\Mail\Events\MessageSending;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\ServiceProvider;
use Sumaq\Tienda\Console\ConfigurarMercadoPago;
use Sumaq\Tienda\Console\ConfigurarTienda;
use Sumaq\Tienda\Services\Constancia;
use Webkul\Checkout\Models\CartAddress;

class TiendaServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(dirname(__DIR__).'/Config/carriers.php', 'carriers');

        $this->mergeConfigFrom(dirname(__DIR__).'/Config/system.php', 'core');
    }

    public function boot(): void
    {
        $this->loadRoutesFrom(dirname(__DIR__).'/Routes/api.php');

        $this->loadTranslationsFrom(dirname(__DIR__).'/Resources/lang', 'tienda');

        $this->loadViewsFrom(dirname(__DIR__).'/Resources/views/tienda', 'tienda');

        // Correos al cliente: estas plantillas tienen prioridad sobre las de Webkul/Shop.
        $this->app->booted(fn () => $this->app['view']->prependNamespace('shop', dirname(__DIR__).'/Resources/views/shop'));

        $this->commands([ConfigurarTienda::class, ConfigurarMercadoPago::class]);

        // El correo es opcional en el checkout: no intentar enviar al correo de relleno.
        Event::listen(MessageSending::class, function (MessageSending $event) {
            foreach ($event->message->getTo() as $destino) {
                if (Constancia::sinCorreo($destino->getAddress())) {
                    return false;
                }
            }
        });

        // La API sólo copia el correo la primera vez y nunca el nombre: si el invitado
        // corrige sus datos, el pedido debe salir con los últimos.
        CartAddress::saved(function (CartAddress $address) {
            if ($address->address_type !== CartAddress::ADDRESS_TYPE_BILLING || ! ($cart = $address->cart) || $cart->customer_id) {
                return;
            }

            $cart->update([
                'customer_email' => $address->email ?: $cart->customer_email,
                'customer_first_name' => $address->first_name,
                'customer_last_name' => $address->last_name,
            ]);
        });
    }
}

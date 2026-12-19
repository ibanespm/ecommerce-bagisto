<?php

namespace Sumaq\MercadoPago\Providers;

use Illuminate\Support\ServiceProvider;

class MercadoPagoServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(dirname(__DIR__).'/Config/mercadopago.php', 'mercadopago');

        // Registra el método de pago en Bagisto.
        $this->mergeConfigFrom(dirname(__DIR__).'/Config/payment-methods.php', 'payment_methods');

        // Agrega los campos al admin (Configuración → Ventas → Métodos de pago).
        $this->mergeConfigFrom(dirname(__DIR__).'/Config/system.php', 'core');
    }

    public function boot(): void
    {
        $this->loadRoutesFrom(dirname(__DIR__).'/Routes/web.php');

        $this->loadTranslationsFrom(dirname(__DIR__).'/Resources/lang', 'mercadopago');
    }
}

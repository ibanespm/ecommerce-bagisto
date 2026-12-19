<?php

use Sumaq\MercadoPago\Payment\MercadoPago;

/*
 * Registro del método de pago en Bagisto (se fusiona con config('payment_methods')).
 * Los valores reales se configuran en Admin → Configuración → Ventas → Métodos de pago.
 */
return [
    'mercadopago' => [
        'class' => MercadoPago::class,
        'code' => 'mercadopago',
        'title' => 'Mercado Pago',
        'description' => 'Paga con tarjeta, Yape u otros medios en Mercado Pago.',
        'active' => false,
        'sandbox' => true,
        'sort' => 1,
    ],
];

<?php

use Sumaq\Tienda\Carriers\DeliveryLima;
use Sumaq\Tienda\Carriers\EnvioProvincia;
use Sumaq\Tienda\Carriers\RecojoTienda;

/*
 * Métodos de envío de la tienda (se fusionan con config('carriers')).
 * Estos son sólo los valores por defecto: se cambian en
 * Admin → Configuración → Ventas → Métodos de envío.
 *
 * tarifa = 0  → el costo no se cobra en la web (gratis o a coordinar; lo explica la descripción).
 * gratis_desde = 0 → sin envío gratis por monto.
 */
return [
    'recojo' => [
        'code' => 'recojo',
        'title' => 'Recojo en tienda',
        'description' => 'Gratis. Te avisamos cuando tu pedido esté listo.',
        'active' => true,
        'tarifa' => '0',
        'gratis_desde' => '0',
        'class' => RecojoTienda::class,
    ],

    'deliverylima' => [
        'code' => 'deliverylima',
        'title' => 'Delivery en Lima y Callao',
        'description' => 'El costo del delivery se coordina por WhatsApp según tu distrito. No se cobra ahora.',
        'active' => true,
        'tarifa' => '0',
        'gratis_desde' => '1000',
        'class' => DeliveryLima::class,
    ],

    'provincia' => [
        'code' => 'provincia',
        'title' => 'Envío a provincia (Shalom)',
        'description' => 'El costo del envío por agencia se coordina por WhatsApp. No se cobra ahora.',
        'active' => true,
        'tarifa' => '0',
        'gratis_desde' => '1000',
        'class' => EnvioProvincia::class,
    ],
];

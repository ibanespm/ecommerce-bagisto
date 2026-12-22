<?php

/*
 * Campos de los envíos propios en Admin → Configuración → Ventas → Métodos de envío.
 */
$campos = fn (bool $conTarifa) => array_merge([
    [
        'name' => 'title',
        'title' => 'tienda::app.envios.titulo',
        'type' => 'text',
        'depends' => 'active:1',
        'validation' => 'required_if:active,1',
        'channel_based' => true,
        'locale_based' => true,
    ], [
        'name' => 'description',
        'title' => 'tienda::app.envios.descripcion',
        'type' => 'textarea',
        'channel_based' => true,
        'locale_based' => true,
    ],
], $conTarifa ? [
    [
        'name' => 'tarifa',
        'title' => 'tienda::app.envios.tarifa',
        'info' => 'tienda::app.envios.tarifa-info',
        'type' => 'text',
        'validation' => 'numeric|min:0',
        'channel_based' => true,
        'locale_based' => false,
    ], [
        'name' => 'gratis_desde',
        'title' => 'tienda::app.envios.gratis-desde',
        'info' => 'tienda::app.envios.gratis-desde-info',
        'type' => 'text',
        'validation' => 'numeric|min:0',
        'channel_based' => true,
        'locale_based' => false,
    ],
] : [], [
    [
        'name' => 'active',
        'title' => 'tienda::app.envios.estado',
        'type' => 'boolean',
        'channel_based' => true,
        'locale_based' => false,
    ],
]);

return [
    [
        'key' => 'sales.carriers.recojo',
        'name' => 'tienda::app.envios.recojo',
        'info' => 'tienda::app.envios.recojo-info',
        'sort' => 3,
        'fields' => $campos(false),
    ], [
        'key' => 'sales.carriers.deliverylima',
        'name' => 'tienda::app.envios.lima',
        'info' => 'tienda::app.envios.lima-info',
        'sort' => 4,
        'fields' => $campos(true),
    ], [
        'key' => 'sales.carriers.provincia',
        'name' => 'tienda::app.envios.provincia',
        'info' => 'tienda::app.envios.provincia-info',
        'sort' => 5,
        'fields' => $campos(true),
    ],
];

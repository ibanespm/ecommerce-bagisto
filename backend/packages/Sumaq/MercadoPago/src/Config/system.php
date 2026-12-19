<?php

/*
 * Campos del método en Admin → Configuración → Ventas → Métodos de pago.
 * Se guardan en la tabla core_config con la clave sales.payment_methods.mercadopago.*
 */
return [
    [
        'key' => 'sales.payment_methods.mercadopago',
        'name' => 'mercadopago::app.admin.title',
        'info' => 'mercadopago::app.admin.info',
        'sort' => 0,
        'fields' => [
            [
                'name' => 'active',
                'title' => 'admin::app.configuration.index.sales.payment-methods.status',
                'type' => 'boolean',
                'channel_based' => true,
                'locale_based' => false,
            ], [
                'name' => 'title',
                'title' => 'admin::app.configuration.index.sales.payment-methods.title',
                'type' => 'text',
                'depends' => 'active:1',
                'validation' => 'required_if:active,1',
                'channel_based' => true,
                'locale_based' => true,
            ], [
                'name' => 'description',
                'title' => 'admin::app.configuration.index.sales.payment-methods.description',
                'type' => 'textarea',
                'depends' => 'active:1',
                'channel_based' => true,
                'locale_based' => true,
            ], [
                'name' => 'access_token',
                'title' => 'mercadopago::app.admin.access-token',
                'info' => 'mercadopago::app.admin.access-token-info',
                'type' => 'password',
                'depends' => 'active:1',
                'validation' => 'required_if:active,1',
                'channel_based' => true,
                'locale_based' => false,
            ], [
                'name' => 'webhook_secret',
                'title' => 'mercadopago::app.admin.webhook-secret',
                'info' => 'mercadopago::app.admin.webhook-secret-info',
                'type' => 'password',
                'depends' => 'active:1',
                'channel_based' => true,
                'locale_based' => false,
            ], [
                'name' => 'statement_descriptor',
                'title' => 'mercadopago::app.admin.statement-descriptor',
                'info' => 'mercadopago::app.admin.statement-descriptor-info',
                'type' => 'text',
                'depends' => 'active:1',
                'validation' => 'max:22',
                'channel_based' => true,
                'locale_based' => false,
            ], [
                'name' => 'sandbox',
                'title' => 'admin::app.configuration.index.sales.payment-methods.sandbox',
                'info' => 'mercadopago::app.admin.sandbox-info',
                'type' => 'boolean',
                'depends' => 'active:1',
                'channel_based' => true,
                'locale_based' => false,
            ], [
                'name' => 'sort',
                'title' => 'admin::app.configuration.index.sales.payment-methods.sort-order',
                'type' => 'number',
                'depends' => 'active:1',
                'validation' => 'required_if:active,1|integer|min:1',
                'channel_based' => true,
                'locale_based' => false,
            ],
        ],
    ],
];

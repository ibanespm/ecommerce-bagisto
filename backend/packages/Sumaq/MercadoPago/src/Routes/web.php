<?php

use Illuminate\Support\Facades\Route;
use Sumaq\MercadoPago\Http\Controllers\MercadoPagoController;

/*
 * Sin el grupo "web": no hay sesión ni CSRF (Mercado Pago y el servidor Next no
 * tienen cookies de Laravel). El Nginx interno publica /mercadopago
 * (docker/nginx/templates/default.conf.template).
 */
Route::prefix('mercadopago')
    ->middleware('throttle:60,1')
    ->controller(MercadoPagoController::class)
    ->group(function () {
        Route::post('webhook', 'webhook')->name('mercadopago.webhook');

        Route::get('confirmar', 'confirm')->name('mercadopago.confirm');
    });

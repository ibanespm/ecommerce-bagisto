<?php

use Illuminate\Support\Facades\Route;
use Sumaq\Tienda\Http\Controllers\ConstanciaController;

Route::prefix('api/tienda')
    ->middleware('throttle:120,1')
    ->controller(ConstanciaController::class)
    ->group(function () {
        Route::get('pedido/{referencia}', 'ver')->where('referencia', '[0-9]+-[a-f0-9]{32}')->name('tienda.constancia');

        Route::get('referencia', 'referencia')->name('tienda.constancia.referencia');
    });

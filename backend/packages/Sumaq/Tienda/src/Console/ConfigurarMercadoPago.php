<?php

namespace Sumaq\Tienda\Console;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;

/**
 * Guarda el Access Token de Mercado Pago. Se escribe sin mostrarse (o por la entrada
 * estándar) para que no quede en el historial ni en git.
 */
class ConfigurarMercadoPago extends Command
{
    protected $signature = 'sumaq:mercadopago {--stdin : Leer el token de la entrada estándar}';

    protected $description = 'Valida y guarda el Access Token de Mercado Pago';

    public function handle(): int
    {
        $token = trim((string) ($this->option('stdin') ? fgets(STDIN) : $this->secret('Access Token')));

        $cuenta = Http::withToken($token)->timeout(15)->get(config('mercadopago.api_url').'/users/me');

        if (! $cuenta->successful()) {
            $this->error('Mercado Pago no aceptó el token (código '.$cuenta->status().'). No se cambió nada.');

            return self::FAILURE;
        }

        $anterior = core()->getConfigData('sales.payment_methods.mercadopago.access_token');

        foreach (['active' => '1', 'sandbox' => '0', 'access_token' => $token] as $campo => $valor) {
            ConfigurarTienda::guardar('sales.payment_methods.mercadopago.'.$campo, $valor);
        }

        // La clave del webhook es de cada aplicación: con la anterior se rechazarían los avisos (401).
        if ($anterior && $anterior !== $token && core()->getConfigData('sales.payment_methods.mercadopago.webhook_secret')) {
            ConfigurarTienda::guardar('sales.payment_methods.mercadopago.webhook_secret', '');
            $this->warn('Se borró la clave secreta del webhook anterior: copia la de esta aplicación en el admin.');
        }

        $prueba = in_array('test_user', $cuenta->json('tags') ?? [], true);

        $this->info('Token guardado. Cuenta '.$cuenta->json('id').' ('.$cuenta->json('site_id').').');

        $prueba
            ? $this->warn('Es una cuenta de PRUEBA: la tienda NO cobrará dinero real.')
            : $this->warn('Es una cuenta REAL: la tienda cobrará dinero de verdad.');

        return self::SUCCESS;
    }
}

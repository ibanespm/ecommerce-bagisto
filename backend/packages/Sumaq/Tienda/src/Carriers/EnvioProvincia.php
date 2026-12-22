<?php

namespace Sumaq\Tienda\Carriers;

class EnvioProvincia extends EnvioTienda
{
    protected $code = 'provincia';

    protected $method = 'provincia_provincia';

    /** Incluye Lima: sus provincias (Huaral, Cañete...) se atienden por agencia. */
    protected function llegaA(string $departamento): bool
    {
        return $departamento !== 'callao';
    }
}

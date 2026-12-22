<?php

namespace Sumaq\Tienda\Carriers;

class DeliveryLima extends EnvioTienda
{
    protected $code = 'deliverylima';

    protected $method = 'deliverylima_deliverylima';

    protected function llegaA(string $departamento): bool
    {
        return in_array($departamento, ['lima', 'callao'], true);
    }
}

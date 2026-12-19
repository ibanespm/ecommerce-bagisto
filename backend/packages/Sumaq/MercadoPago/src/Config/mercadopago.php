<?php

return [
    // URL pública de la tienda Next. Mercado Pago devuelve al cliente a
    // {frontend_url}/pago/mercadopago al terminar (o abandonar) el pago.
    'frontend_url' => rtrim((string) env('FRONTEND_URL', 'http://localhost:3000'), '/'),

    'api_url' => 'https://api.mercadopago.com',

    // Minutos que se reutiliza la misma preferencia si el carrito no cambió.
    'preference_ttl' => 60,
];

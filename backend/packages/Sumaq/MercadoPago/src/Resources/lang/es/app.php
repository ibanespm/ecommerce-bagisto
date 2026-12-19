<?php

return [
    'admin' => [
        'title' => 'Mercado Pago',
        'info' => 'Checkout Pro: el cliente paga en la página de Mercado Pago (tarjetas, Yape y otros medios).',
        'access-token' => 'Access Token',
        'access-token-info' => 'Mercado Pago → Tus integraciones → tu aplicación → Credenciales. Usa el de prueba mientras "Modo de prueba" esté activo.',
        'webhook-secret' => 'Clave secreta del webhook',
        'webhook-secret-info' => 'Tus integraciones → Webhooks → Configurar notificaciones. Si se llena, se rechazan avisos sin firma válida.',
        'statement-descriptor' => 'Nombre en el estado de cuenta',
        'statement-descriptor-info' => 'Texto que verá el cliente en su tarjeta (máx. 22 caracteres). Opcional.',
        'sandbox-info' => 'Actívalo mientras pruebas con credenciales y usuarios de prueba.',
    ],

    'errors' => [
        'preference' => 'No se pudo iniciar el pago con Mercado Pago. Intenta nuevamente en unos minutos.',
    ],
];

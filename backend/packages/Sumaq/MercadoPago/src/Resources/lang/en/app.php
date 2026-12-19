<?php

return [
    'admin' => [
        'title' => 'Mercado Pago',
        'info' => 'Checkout Pro: the customer pays on the Mercado Pago page (cards, Yape and other methods).',
        'access-token' => 'Access Token',
        'access-token-info' => 'Mercado Pago → Your integrations → your application → Credentials. Use the test one while "Sandbox" is on.',
        'webhook-secret' => 'Webhook secret key',
        'webhook-secret-info' => 'Your integrations → Webhooks → Configure notifications. When set, notifications without a valid signature are rejected.',
        'statement-descriptor' => 'Statement descriptor',
        'statement-descriptor-info' => 'Text shown on the customer card statement (max 22 characters). Optional.',
        'sandbox-info' => 'Enable while testing with test credentials and test users.',
    ],

    'errors' => [
        'preference' => 'Could not start the Mercado Pago payment. Please try again in a few minutes.',
    ],
];

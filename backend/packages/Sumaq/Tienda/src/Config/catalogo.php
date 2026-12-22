<?php

/*
 * Datos que aplica `php artisan sumaq:configurar`. Los datos del negocio (RUC, titular,
 * dirección, teléfonos) NO van aquí ni en git: se leen de storage/app/negocio.json.
 */
return [
    // Atributos: "Nombre admin" en inglés → español. El código del atributo no se toca.
    'atributos' => [
        'name' => ['Name', 'Nombre'],
        'url_key' => ['URL Key', 'URL amigable'],
        'tax_category_id' => ['Tax Category', 'Categoría de impuesto'],
        'new' => ['New', 'Nuevo'],
        'featured' => ['Featured', 'Destacado'],
        'visible_individually' => ['Visible Individually', 'Visible individualmente'],
        'status' => ['Status', 'Estado'],
        'short_description' => ['Short Description', 'Descripción corta'],
        'description' => ['Description', 'Descripción'],
        'price' => ['Price', 'Precio'],
        'cost' => ['Cost', 'Costo'],
        'special_price' => ['Special Price', 'Precio especial'],
        'special_price_from' => ['Special Price From', 'Precio especial desde'],
        'special_price_to' => ['Special Price To', 'Precio especial hasta'],
        'meta_title' => ['Meta Title', 'Meta título'],
        'meta_keywords' => ['Meta Keywords', 'Meta palabras clave'],
        'meta_description' => ['Meta Description', 'Meta descripción'],
        'length' => ['Length', 'Largo'],
        'width' => ['Width', 'Ancho'],
        'height' => ['Height', 'Alto'],
        'weight' => ['Weight', 'Peso'],
        'size' => ['Size', 'Talla'],
        'brand' => ['Brand', 'Marca'],
        'guest_checkout' => ['Guest Checkout', 'Compra como invitado'],
        'product_number' => ['Product Number', 'Número de producto'],
        'manage_stock' => ['Manage Stock', 'Gestionar stock'],
        'allow_rma' => ['Allow RMA', 'Permitir devoluciones (RMA)'],
        'rma_rule_id' => ['RMA Rules', 'Reglas de devolución'],
    ],

    'opciones' => [
        'color' => ['Red' => 'Rojo', 'Green' => 'Verde', 'Yellow' => 'Amarillo', 'Black' => 'Negro', 'White' => 'Blanco'],
        'size' => ['S' => 'S', 'M' => 'M', 'L' => 'L', 'XL' => 'XL'],
    ],

    // [tabla, columna, inglés, español]. Sólo cambia si el valor sigue siendo el de fábrica.
    // El evento de marketing "Birthday" NO se traduce: Campaign.php lo busca por ese nombre.
    'nombres' => [
        ['attribute_families', 'name', 'Default', 'Predeterminado'],
        ['customer_groups', 'name', 'Guest', 'Invitado'],
        ['customer_groups', 'name', 'Wholesale', 'Mayorista'],
        ['inventory_sources', 'name', 'Default', 'Almacén principal'],
        ['roles', 'name', 'Administrator', 'Administrador'],
        ['roles', 'description', 'This role users will have all the access', 'Los usuarios con este rol tienen acceso total'],
        ['currencies', 'name', 'United States Dollar', 'Dólar estadounidense'],
        ['theme_customizations', 'name', 'Footer Links', 'Enlaces del pie de página'],
        ['theme_customizations', 'name', 'Services Content', 'Servicios'],
        ['rma_reasons', 'title', 'Manufacturer Defect', 'Defecto de fábrica'],
        ['rma_reasons', 'title', 'Damaged During Shipping', 'Dañado durante el envío'],
        ['rma_reasons', 'title', 'Wrong Description Online', 'La descripción no coincide'],
        ['rma_reasons', 'title', 'Dead On Arrival', 'Llegó sin funcionar'],
        ['rma_reasons', 'title', 'Product Not Received Yet', 'Producto aún no recibido'],
        ['rma_statuses', 'title', 'Pending Review', 'Pendiente de revisión'],
        ['rma_statuses', 'title', 'Approved', 'Aprobado'],
        ['rma_statuses', 'title', 'Awaiting Return', 'Esperando devolución'],
        ['rma_statuses', 'title', 'Return In Transit', 'Devolución en camino'],
        ['rma_statuses', 'title', 'Refunded', 'Reembolsado'],
        ['rma_statuses', 'title', 'Solved', 'Resuelto'],
        ['rma_statuses', 'title', 'Request Declined', 'Solicitud rechazada'],
        ['rma_statuses', 'title', 'Item Canceled', 'Artículo cancelado'],
        ['rma_statuses', 'title', 'Request Canceled', 'Solicitud cancelada'],
        ['rma_rules', 'name', 'Basic', 'Básica'],
    ],

    'marcas' => ['JBL', 'Sony', 'Lidmi', 'Hoco', 'Ugreen', 'Cuktech', 'Romax', 'Sanci', '1Hora', 'LBX', 'Borofone', 'Acefast'],

    /*
     * Categorías en el orden del menú (primero las que ya tienen productos).
     * 'era' => nombre anterior de una categoría existente: se renombra, su URL no cambia.
     * 'productos' => SKU o palabra del nombre (LIKE) para ubicar los productos que ya existen.
     */
    'categorias' => [
        ['slug' => 'tripodes', 'nombre' => 'Trípodes', 'hijas' => [
            ['slug' => 'tripodes-con-ia', 'nombre' => 'Trípodes con IA', 'productos' => ['sku', 'TRIP-IA-%']],
            ['slug' => 'tripodes-portatiles', 'nombre' => 'Trípodes portátiles'],
            ['slug' => 'tripodes-clasicos', 'nombre' => 'Trípodes clásicos'],
            ['slug' => 'tripodes-tipo-brazo', 'nombre' => 'Trípodes tipo brazo'],
        ]],
        ['slug' => 'iluminacion', 'nombre' => 'Luces', 'era' => 'Iluminación', 'hijas' => [
            ['slug' => 'luces-portatiles', 'nombre' => 'Luces portátiles'],
            ['slug' => 'paneles-led', 'nombre' => 'Paneles de luz', 'era' => 'Paneles LED'],
            ['slug' => 'aros-de-luz', 'nombre' => 'Aros de luz'],
        ]],
        ['slug' => 'microfonos', 'nombre' => 'Micrófonos', 'hijas' => [
            ['slug' => 'microfonos-solaperos', 'nombre' => 'Solaperos'],
            ['slug' => 'microfonos-inalambricos', 'nombre' => 'Inalámbricos'],
            ['slug' => 'microfonos-usb-streaming', 'nombre' => 'USB y streaming'],
            ['slug' => 'microfonos-mano-karaoke', 'nombre' => 'De mano y karaoke'],
        ]],
        ['slug' => 'estabilizadores-gimbal', 'nombre' => 'Estabilizadores', 'era' => 'Estabilizadores gimbal', 'hijas' => [
            ['slug' => 'estabilizadores-hohem', 'nombre' => 'Hohem', 'productos' => ['name', '%Hohem%']],
            ['slug' => 'estabilizadores-dji', 'nombre' => 'DJI', 'productos' => ['name', '%DJI%']],
            ['slug' => 'estabilizadores-zhiyun', 'nombre' => 'Zhiyun', 'productos' => ['name', '%Zhiyun%']],
            ['slug' => 'estabilizadores-clasicos', 'nombre' => 'Clásicos'],
        ]],
        ['slug' => 'jaulas-para-camara', 'nombre' => 'Kits de grabación', 'era' => 'Jaulas para cámara', 'hijas' => [
            ['slug' => 'jaulas-de-metal', 'nombre' => 'Jaulas de metal', 'productos' => ['name', '%metálica%']],
            ['slug' => 'jaulas-de-aluminio', 'nombre' => 'Jaulas de aluminio', 'productos' => ['name', '%aluminio%']],
            ['slug' => 'jaulas-de-plastico', 'nombre' => 'Jaulas de plástico'],
        ]],
        ['slug' => 'adaptadores', 'nombre' => 'Adaptadores'],
        ['slug' => 'audio', 'nombre' => 'Audio', 'hijas' => [
            ['slug' => 'audifonos-bluetooth', 'nombre' => 'Audífonos Bluetooth'],
            ['slug' => 'audifonos-con-cable', 'nombre' => 'Audífonos con cable'],
            ['slug' => 'audifonos-gamer', 'nombre' => 'Audífonos gamer'],
        ]],
        ['slug' => 'parlantes', 'nombre' => 'Parlantes', 'hijas' => [
            ['slug' => 'parlantes-jbl', 'nombre' => 'JBL'],
            ['slug' => 'parlantes-sony', 'nombre' => 'Sony'],
            ['slug' => 'parlantes-lidmi', 'nombre' => 'Lidmi'],
        ]],
        ['slug' => 'carga-y-energia', 'nombre' => 'Carga y energía', 'hijas' => [
            ['slug' => 'cargadores', 'nombre' => 'Cargadores'],
            ['slug' => 'cables', 'nombre' => 'Cables'],
            ['slug' => 'cargadores-para-auto', 'nombre' => 'Cargadores para auto'],
        ]],
        ['slug' => 'power-banks', 'nombre' => 'Power banks'],
        ['slug' => 'soportes', 'nombre' => 'Soportes', 'hijas' => [
            ['slug' => 'holders-para-carro', 'nombre' => 'Holders para carro'],
            ['slug' => 'soportes-para-escritorio', 'nombre' => 'Soportes para escritorio'],
            ['slug' => 'soportes-moto-y-bici', 'nombre' => 'Soportes para moto y bici'],
            ['slug' => 'soportes-para-laptop', 'nombre' => 'Soportes para laptop'],
            ['slug' => 'coolers', 'nombre' => 'Coolers'],
        ]],
        ['slug' => 'relojes', 'nombre' => 'Relojes', 'hijas' => [
            ['slug' => 'smartwatch-adultos', 'nombre' => 'Smartwatch adultos'],
            ['slug' => 'smartwatch-ninos', 'nombre' => 'Smartwatch niños'],
            ['slug' => 'correas', 'nombre' => 'Correas'],
            ['slug' => 'cases-para-smartwatch', 'nombre' => 'Cases protectores para smartwatch'],
        ]],
        ['slug' => 'videojuegos', 'nombre' => 'Videojuegos', 'hijas' => [
            ['slug' => 'consolas', 'nombre' => 'Consolas'],
            ['slug' => 'mandos', 'nombre' => 'Mandos'],
            ['slug' => 'accesorios-videojuegos', 'nombre' => 'Accesorios'],
        ]],
        ['slug' => 'ofertas', 'nombre' => 'Ofertas'],
    ],
];

<?php

namespace Sumaq\Tienda\Console;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Webkul\Category\Repositories\CategoryRepository;

/**
 * Configura la tienda con los datos del cliente. Se puede ejecutar las veces que haga
 * falta: sólo reemplaza valores de fábrica o de ejemplo, no lo que ya se editó en el admin.
 *
 *   php artisan sumaq:configurar --simular   # muestra los cambios sin guardar
 *   php artisan sumaq:configurar
 */
class ConfigurarTienda extends Command
{
    protected $signature = 'sumaq:configurar {--simular : Mostrar los cambios sin guardarlos}';

    protected $description = 'Aplica nombres en español, datos del negocio, categorías, marcas, envíos y pagos';

    protected int $cambios = 0;

    public function handle(CategoryRepository $categorias): int
    {
        $archivo = storage_path('app/negocio.json');
        $negocio = is_file($archivo) ? json_decode((string) file_get_contents($archivo), true) : null;

        if (! is_array($negocio)) {
            $this->error("Falta $archivo con los datos del negocio (formato en docs/ARQUITECTURA.md).");

            return self::FAILURE;
        }

        $datos = require dirname(__DIR__).'/Config/catalogo.php';

        DB::beginTransaction();

        try {
            $this->traducir($datos);
            $this->marcas($datos['marcas']);
            $this->categorias($categorias, $datos['categorias']);
            $this->negocio($negocio);
            $this->ventas($negocio);
            $this->temaYPaginas($negocio);
        } catch (\Throwable $e) {
            DB::rollBack();

            throw $e;
        }

        if ($this->option('simular')) {
            DB::rollBack();
            $this->warn("Simulación: {$this->cambios} cambios, nada se guardó.");

            return self::SUCCESS;
        }

        DB::commit();
        Cache::flush();
        $this->info("Listo: {$this->cambios} cambios.");

        return self::SUCCESS;
    }

    protected function anotar(string $texto): void
    {
        $this->cambios++;
        $this->line('  · '.$texto);
    }

    // ------------------------------------------------------------ nombres en español
    protected function traducir(array $datos): void
    {
        foreach ($datos['atributos'] as $codigo => [$ingles, $espanol]) {
            if (DB::table('attributes')->where(['code' => $codigo, 'admin_name' => $ingles])->update(['admin_name' => $espanol])) {
                $this->anotar("Atributo $codigo: $ingles → $espanol");
            }
        }

        foreach ($datos['opciones'] as $codigo => $opciones) {
            $atributo = DB::table('attributes')->where('code', $codigo)->value('id');

            foreach ($opciones as $ingles => $espanol) {
                $opcion = DB::table('attribute_options')->where('attribute_id', $atributo)->whereIn('admin_name', [$ingles, $espanol])->first();

                if (! $opcion) {
                    continue;
                }

                if ($opcion->admin_name !== $espanol) {
                    DB::table('attribute_options')->where('id', $opcion->id)->update(['admin_name' => $espanol]);
                    $this->anotar("Opción de $codigo: $ingles → $espanol");
                }

                $clave = ['attribute_option_id' => $opcion->id, 'locale' => 'es'];

                if (! DB::table('attribute_option_translations')->where($clave)->exists()) {
                    DB::table('attribute_option_translations')->insert($clave + ['label' => $espanol]);
                }
            }
        }

        foreach ($datos['nombres'] as [$tabla, $columna, $ingles, $espanol]) {
            // BINARY: MySQL no distingue mayúsculas al comparar.
            if (DB::table($tabla)->whereRaw("BINARY `$columna` = ?", [$ingles])->update([$columna => $espanol])) {
                $this->anotar("$tabla: $ingles → $espanol");
            }
        }

        $raiz = DB::table('category_translations')->where(['category_id' => 1, 'locale' => 'es', 'name' => 'Root'])
            ->update(['name' => 'Raíz', 'description' => 'Descripción de la categoría raíz']);

        if ($raiz) {
            $this->anotar('Categoría raíz: Root → Raíz');
        }
    }

    protected function marcas(array $marcas): void
    {
        $atributo = DB::table('attributes')->where('code', 'brand')->value('id');
        $orden = (int) DB::table('attribute_options')->where('attribute_id', $atributo)->max('sort_order');

        foreach ($marcas as $marca) {
            if (DB::table('attribute_options')->where(['attribute_id' => $atributo, 'admin_name' => $marca])->exists()) {
                continue;
            }

            $id = DB::table('attribute_options')->insertGetId([
                'attribute_id' => $atributo, 'admin_name' => $marca, 'sort_order' => ++$orden,
            ]);

            foreach (['es', 'en'] as $locale) {
                DB::table('attribute_option_translations')->insert(['attribute_option_id' => $id, 'locale' => $locale, 'label' => $marca]);
            }

            $this->anotar("Marca nueva: $marca");
        }
    }

    // ------------------------------------------------------------ categorías
    protected function categorias(CategoryRepository $repo, array $arbol, int $padre = 1): void
    {
        foreach ($arbol as $i => $c) {
            $id = DB::table('category_translations')->where('slug', $c['slug'])->value('category_id');

            if (! $id) {
                $id = $repo->create([
                    'locale' => 'all',
                    'name' => $c['nombre'],
                    'slug' => $c['slug'],
                    'description' => $c['nombre'],
                    'position' => $i + 1,
                    'status' => 1,
                    'display_mode' => 'products_and_description',
                    'parent_id' => $padre,
                    'attributes' => DB::table('attributes')->whereIn('code', ['price', 'brand'])->pluck('id')->all(),
                ])->id;

                $this->anotar('Categoría nueva: '.$c['nombre']);
                $this->ubicarProductos($id, $c);
            } elseif (isset($c['era'])) {
                $n = DB::table('category_translations')->where(['category_id' => $id, 'name' => $c['era']])
                    ->update(['name' => $c['nombre'], 'description' => $c['nombre']]);

                if ($n) {
                    DB::table('categories')->where('id', $id)->update(['position' => $i + 1]);
                    $this->anotar("Categoría: {$c['era']} → {$c['nombre']}");
                }
            }

            $this->categorias($repo, $c['hijas'] ?? [], $id);
        }
    }

    /** Sólo al crear la categoría: después manda lo que se asigne en el admin. */
    protected function ubicarProductos(int $categoria, array $c): void
    {
        if ($c['slug'] === 'ofertas') {
            $productos = DB::table('product_flat')->whereNull('parent_id')->where('special_price', '>', 0)
                ->whereColumn('special_price', '<', 'price')->distinct()->pluck('product_id');
        } elseif (isset($c['productos'])) {
            $padre = DB::table('categories')->where('id', $categoria)->value('parent_id');
            $productos = DB::table('product_flat')->where($c['productos'][0], 'like', $c['productos'][1])
                ->whereIn('product_id', DB::table('product_categories')->where('category_id', $padre)->select('product_id'))
                ->distinct()->pluck('product_id');
        } else {
            return;
        }

        foreach ($productos as $producto) {
            DB::table('product_categories')->insertOrIgnore(['product_id' => $producto, 'category_id' => $categoria]);
        }

        $this->anotar("  {$productos->count()} productos en {$c['nombre']}");
    }

    // ------------------------------------------------------------ configuración
    /** Guarda en core_config respetando si el campo es por canal o por idioma. */
    public static function guardar(string $codigo, string $valor): void
    {
        $campo = core()->getConfigField($codigo) ?? [];

        DB::table('core_config')->updateOrInsert([
            'code' => $codigo,
            'channel_code' => ! empty($campo['channel_based']) ? 'default' : null,
            'locale_code' => ! empty($campo['locale_based']) ? 'es' : null,
        ], ['value' => $valor, 'updated_at' => now()]);

        Cache::flush();
    }

    /** Sólo si aún no se configuró (o tiene uno de los valores a reemplazar). */
    protected function config(string $codigo, ?string $valor, array $reemplazar = []): void
    {
        $actual = DB::table('core_config')->where('code', $codigo)->first();

        if ($valor === null || $valor === '' || ($actual && ($actual->value === $valor || ! in_array($actual->value, $reemplazar, true)))) {
            return;
        }

        self::guardar($codigo, $valor);
        $this->anotar("$codigo = ".mb_strimwidth($valor, 0, 70, '…'));
    }

    protected function negocio(array $n): void
    {
        if (! DB::table('channel_translations')->where(['channel_id' => 1, 'locale' => 'es'])->exists()) {
            DB::table('channel_translations')->insert([
                'channel_id' => 1, 'locale' => 'es', 'name' => $n['tienda'], 'description' => $n['descripcion'],
                'maintenance_mode_text' => '',
                'home_seo' => json_encode(['meta_title' => $n['tienda'], 'meta_keywords' => '', 'meta_description' => $n['descripcion']], JSON_UNESCAPED_UNICODE),
                'created_at' => now(), 'updated_at' => now(),
            ]);
            DB::table('channel_translations')->where(['channel_id' => 1, 'locale' => 'en', 'name' => 'Default'])->update(['name' => $n['tienda']]);
            $this->anotar('Canal: '.$n['tienda']);
        }

        foreach (['country' => 'PE', 'state' => 'Lima', 'city' => $n['ciudad'], 'address' => $n['direccion'], 'zipcode' => '15001',
            'store_name' => $n['titular'], 'vat_number' => $n['ruc'], 'contact' => $n['telefonos'][0]] as $campo => $valor) {
            $this->config('sales.shipping.origin.'.$campo, $valor);
        }

        foreach (['sender_name' => $n['tienda'], 'admin_name' => $n['tienda'], 'admin_email' => $n['correo_pedidos'],
            'contact_name' => $n['tienda'], 'contact_email' => $n['correo']] as $campo => $valor) {
            $this->config('emails.configure.email_settings.'.$campo, $valor, $n['reemplazar'] ?? []);
        }

        $almacen = DB::table('inventory_sources')->where('contact_email', 'warehouse@example.com')->update([
            'contact_name' => $n['tienda'], 'contact_email' => $n['correo'], 'contact_number' => $n['telefonos'][0],
            'country' => 'PE', 'state' => 'Lima', 'city' => $n['ciudad'], 'street' => $n['direccion'], 'postcode' => '15001',
        ]);

        if ($almacen) {
            $this->anotar('Datos del almacén');
        }
    }

    protected function ventas(array $n): void
    {
        $this->config('customer.address.requirements.postcode', '0', ['1']);

        // Envíos: los de fábrica cobraban S/ 10 por unidad y estaban en inglés.
        $this->config('sales.carriers.flatrate.active', '0');
        $this->config('sales.carriers.free.active', '0');
        $this->config('sales.carriers.recojo.description', 'Gratis. '.$n['direccion'].'. '.$n['horario'].'.');

        // Pagos que no operan en Perú o usan credenciales de ejemplo.
        foreach (['stripe', 'razorpay', 'payu', 'phonepe', 'paypal_standard', 'paypal_smart_button', 'cashondelivery'] as $metodo) {
            $this->config("sales.payment_methods.$metodo.active", '0');
        }

        $this->config('sales.payment_methods.mercadopago.title', 'Mercado Pago');
        $this->config('sales.payment_methods.mercadopago.description', 'Tarjeta de crédito o débito, Yape y más');
        $this->config('sales.payment_methods.mercadopago.statement_descriptor', 'SUMAQIMPORT');
        $this->config('sales.payment_methods.mercadopago.sort', '1');
        $this->config('sales.payment_methods.moneytransfer.active', '1');
        $this->config('sales.payment_methods.moneytransfer.title', 'Separa tu pedido por WhatsApp');
        $this->config('sales.payment_methods.moneytransfer.description', $n['separacion']);
        $this->config('sales.payment_methods.moneytransfer.sort', '2');
    }

    // ------------------------------------------------------------ tema y páginas
    protected function bloque(string $tipo, string $marca, callable $cambio): void
    {
        $filas = DB::table('theme_customization_translations as t')
            ->join('theme_customizations as c', 'c.id', '=', 't.theme_customization_id')
            ->where('c.type', $tipo)->where('t.locale', 'es')->where('t.options', 'like', "%$marca%")
            ->get(['t.id', 't.options', 'c.name']);

        foreach ($filas as $fila) {
            DB::table('theme_customization_translations')->where('id', $fila->id)->update([
                'options' => json_encode($cambio(json_decode($fila->options, true)), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            ]);
            $this->anotar('Tema: '.$fila->name);
        }
    }

    /**
     * Añade al bloque "Menú principal y contacto" las redes que aún no estén, sin tocar lo demás.
     */
    protected function redesFaltantes(array $redes): void
    {
        $filas = DB::table('theme_customization_translations as t')
            ->join('theme_customizations as c', 'c.id', '=', 't.theme_customization_id')
            ->where('c.type', 'footer_links')->where('c.name', 'like', 'Men%')->where('t.locale', 'es')
            ->get(['t.id', 't.options']);

        foreach ($filas as $fila) {
            $opciones = json_decode($fila->options, true);
            $contacto = array_values($opciones['column_3'] ?? []);
            $titulos = array_map(fn ($e) => mb_strtolower($e['title'] ?? ''), $contacto);

            foreach ($redes as $red => $url) {
                if (in_array(mb_strtolower($red), $titulos, true)) {
                    continue;
                }

                $contacto[] = ['url' => $url, 'title' => $red, 'sort_order' => count($contacto) + 1];
                $this->anotar("Red social: $red");
            }

            if (count($contacto) > count($titulos)) {
                $opciones['column_3'] = $contacto;
                DB::table('theme_customization_translations')->where('id', $fila->id)->update([
                    'options' => json_encode($opciones, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                ]);
            }
        }
    }

    protected function temaYPaginas(array $n): void
    {
        $this->bloque('footer_links', '999999999', function (array $o) use ($n) {
            $enlaces = [];

            foreach ($n['telefonos'] as $i => $tel) {
                $numero = '51'.preg_replace('/\D/', '', $tel);

                if ($i === 0) {
                    $enlaces[] = ["tel:+$numero", $tel];
                }

                $enlaces[] = ["https://wa.me/$numero", 'WhatsApp '.$tel];
            }

            $enlaces[] = ['mailto:'.$n['correo'], $n['correo']];
            $enlaces[] = [$n['mapa'], $n['direccion_corta']];

            foreach ($n['redes'] as $red => $url) {
                $enlaces[] = [$url, $red];
            }

            $o['column_3'] = array_map(
                fn ($e, $i) => ['url' => $e[0], 'title' => $e[1], 'sort_order' => $i + 1],
                $enlaces,
                array_keys($enlaces)
            );

            return $o;
        });

        $this->redesFaltantes($n['redes']);

        $this->bloque('services_content', 'PayU', function (array $o) {
            foreach ($o['services'] as &$servicio) {
                $servicio['description'] = str_replace('PayU', 'Mercado Pago', $servicio['description']);
            }

            return $o;
        });

        // Enlaces del pie con el nombre anterior de la categoría.
        foreach (['Iluminación' => 'Luces', 'Gimbals' => 'Estabilizadores'] as $antes => $ahora) {
            $this->bloque('footer_links', '"'.$antes.'"', function (array $o) use ($antes, $ahora) {
                array_walk_recursive($o, function (&$v, $k) use ($antes, $ahora) {
                    $v = $k === 'title' && $v === $antes ? $ahora : $v;
                });

                return $o;
            });
        }

        $creada = $this->pagina('envios-y-recojo', 'Envíos y recojo en tienda', $n['paginas']['envios'], []);

        if ($creada) {
            $this->enlacePie('/envios-y-recojo', 'Envíos y recojo en tienda');
        }

        $this->pagina('contacto', 'Contacto', $n['paginas']['contacto'], ['Edita este texto desde el panel']);
    }

    protected function enlacePie(string $url, string $titulo): void
    {
        $this->bloque('footer_links', '/search/tripodes', function (array $o) use ($url, $titulo) {
            $o['column_2'][] = ['url' => $url, 'title' => $titulo, 'sort_order' => count($o['column_2'] ?? []) + 1];

            return $o;
        });
    }

    /** Crea la página o reemplaza su contenido si aún tiene el texto de ejemplo. */
    protected function pagina(string $url, string $titulo, string $html, array $ejemplos): bool
    {
        $actual = DB::table('cms_page_translations')->where(['url_key' => $url, 'locale' => 'es'])->first();

        if ($actual) {
            foreach ($ejemplos as $ejemplo) {
                if (str_contains((string) $actual->html_content, $ejemplo)) {
                    DB::table('cms_page_translations')->where('id', $actual->id)->update(['html_content' => $html]);
                    $this->anotar("Página $titulo: contenido");
                }
            }

            return false;
        }

        $id = DB::table('cms_pages')->insertGetId(['created_at' => now(), 'updated_at' => now()]);
        DB::table('cms_page_channels')->insert(['cms_page_id' => $id, 'channel_id' => 1]);

        foreach (['es', 'en'] as $locale) {
            DB::table('cms_page_translations')->insert([
                'cms_page_id' => $id, 'locale' => $locale, 'url_key' => $url, 'page_title' => $titulo, 'html_content' => $html,
                'meta_title' => $titulo, 'meta_description' => $titulo, 'meta_keywords' => '',
            ]);
        }

        $this->anotar("Página nueva: $titulo");

        return true;
    }
}

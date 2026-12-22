<?php

namespace Sumaq\Tienda\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Sumaq\Tienda\Services\Constancia;
use Webkul\Sales\Models\Order;

/** Las llama sólo el servidor de la tienda Next. */
class ConstanciaController extends Controller
{
    public function __construct(protected Constancia $constancia) {}

    /** GET /api/tienda/pedido/{referencia} */
    public function ver(string $referencia): JsonResponse
    {
        $order = $this->constancia->buscar($referencia);

        return $order
            ? response()->json($this->constancia->datos($order))
            : response()->json(['message' => 'Pedido no encontrado'], 404);
    }

    /** GET /api/tienda/referencia?pedido=ID (Authorization: Bearer <token del carrito o del cliente>) */
    public function referencia(Request $request): JsonResponse
    {
        $order = Order::find((int) $request->query('pedido'));
        $token = (string) $request->bearerToken();

        if (! $order || $token === '' || ! $this->constancia->perteneceA($order, $token)) {
            return response()->json(['message' => 'Pedido no encontrado'], 404);
        }

        return response()->json(['referencia' => $this->constancia->referencia($order->id)]);
    }
}

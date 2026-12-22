{{-- Detalle del pedido en los correos al cliente. Variables: $order --}}
@php
    $d = app(\Sumaq\Tienda\Services\Constancia::class)->datos($order);
    $m = fn ($v) => core()->formatPrice($v, $order->order_currency_code);
    $celda = 'padding:12px 8px;border-bottom:1px solid #E2E8F0;font-size:14px;color:#384860;';
@endphp

<table width="100%" style="border-collapse:collapse;margin-bottom:24px;">
    <tr>
        <td style="{{ $celda }}width:35%;color:#64748B;">N.º de pedido</td>
        <td style="{{ $celda }}font-weight:600;">#{{ $d['numero'] }} · {{ $d['fecha'] }}</td>
    </tr>
    <tr>
        <td style="{{ $celda }}color:#64748B;">Cliente</td>
        <td style="{{ $celda }}">{{ $d['cliente']['nombre'] }}@if ($d['cliente']['documento']) · {{ $d['cliente']['documento'] }}@endif · {{ $d['cliente']['telefono'] }}</td>
    </tr>
    <tr>
        <td style="{{ $celda }}color:#64748B;">Entrega</td>
        <td style="{{ $celda }}">{{ $d['entrega']['metodo'] }}<br>{{ $d['entrega']['direccion'] }}</td>
    </tr>
    <tr>
        <td style="{{ $celda }}color:#64748B;">Pago</td>
        <td style="{{ $celda }}">{{ $d['pago']['metodo'] }} · {{ $d['pagado'] ? 'Pagado' : 'Pendiente' }}@if ($d['pago']['operacion'])<br>Operación N.º {{ $d['pago']['operacion'] }}@endif</td>
    </tr>
</table>

<table width="100%" style="border-collapse:collapse;">
    <tr style="background:#F1F5F9;">
        <th style="{{ $celda }}text-align:left;">Producto</th>
        <th style="{{ $celda }}text-align:center;">Cant.</th>
        <th style="{{ $celda }}text-align:right;">Precio</th>
        <th style="{{ $celda }}text-align:right;">Total</th>
    </tr>
    @foreach ($d['items'] as $item)
        <tr>
            <td style="{{ $celda }}">{{ $item['nombre'] }}<br><span style="font-size:12px;color:#94A3B8;">{{ $item['sku'] }}</span></td>
            <td style="{{ $celda }}text-align:center;">{{ $item['cantidad'] }}</td>
            <td style="{{ $celda }}text-align:right;">{{ $m($item['precio']) }}</td>
            <td style="{{ $celda }}text-align:right;">{{ $m($item['total']) }}</td>
        </tr>
    @endforeach
    @foreach (['Subtotal' => $d['subtotal'], 'Descuento' => -$d['descuento'], 'Impuestos' => $d['impuesto'], 'Envío' => $d['envio']] as $rotulo => $monto)
        @if ($rotulo === 'Subtotal' || $monto != 0)
            <tr>
                <td colspan="3" style="padding:8px;text-align:right;font-size:14px;color:#64748B;">{{ $rotulo }}</td>
                <td style="padding:8px;text-align:right;font-size:14px;color:#384860;">{{ $m($monto) }}</td>
            </tr>
        @endif
    @endforeach
    <tr>
        <td colspan="3" style="padding:8px;text-align:right;font-size:18px;font-weight:700;color:#121A26;">Total</td>
        <td style="padding:8px;text-align:right;font-size:18px;font-weight:700;color:#121A26;">{{ $m($d['total']) }}</td>
    </tr>
</table>

@if ($d['entrega']['detalle'])
    <p style="font-size:14px;color:#384860;">{{ $d['entrega']['detalle'] }}</p>
@endif

<p style="margin:28px 0;">
    <a href="{{ app(\Sumaq\Tienda\Services\Constancia::class)->url($order->id) }}" style="background:#0B4F9E;color:#ffffff;padding:14px 28px;border-radius:6px;text-decoration:none;font-weight:600;">Ver mi pedido</a>
</p>

<p style="font-size:12px;color:#64748B;line-height:18px;">
    {{ $d['negocio']['nombre'] }}@if ($d['negocio']['ruc']) · {{ $d['negocio']['titular'] }} · RUC {{ $d['negocio']['ruc'] }}@endif<br>
    {{ $d['negocio']['direccion'] }} · {{ $d['negocio']['telefono'] }}<br>
    Esta constancia no reemplaza a la boleta o factura. Si la necesitas, solicítala a la tienda.
</p>

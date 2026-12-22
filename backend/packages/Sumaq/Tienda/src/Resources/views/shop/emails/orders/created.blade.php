@component('shop::emails.layout')
    <div style="margin-bottom:24px;">
        <span style="font-size:22px;font-weight:600;color:#121A26">Recibimos tu pedido</span>
        <p style="font-size:16px;color:#5E5E5E;line-height:24px;">Hola {{ $order->customer_full_name }}: gracias por tu compra. Este es el detalle.</p>
    </div>

    @include('tienda::pedido', ['order' => $order])
@endcomponent

@component('shop::emails.layout')
    <div style="margin-bottom:24px;">
        <span style="font-size:22px;font-weight:600;color:#121A26">Confirmamos tu pago</span>
        <p style="font-size:16px;color:#5E5E5E;line-height:24px;">Hola {{ $invoice->order->customer_full_name }}: tu pago fue registrado. Este es el detalle de tu compra.</p>
    </div>

    @include('tienda::pedido', ['order' => $invoice->order])
@endcomponent

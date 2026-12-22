import { NextRequest, NextResponse } from "next/server";
import { GUEST_CART_ID, GUEST_CART_TOKEN, IS_GUEST, ORDER_ID } from "@/utils/constants";

/**
 * Retorno desde Mercado Pago (back_urls de la preferencia).
 *
 * Mercado Pago redirige aquí con ?payment_id=...&status=...&external_reference=...
 * No se confía en esos parámetros: se pide al backend que consulte el pago en la API de
 * Mercado Pago y cree el pedido (backend/packages/Sumaq/MercadoPago). Según el resultado:
 *   aprobado  → /pedido/{referencia} (constancia con el detalle de la compra)
 *   pendiente → /pago/resultado?estado=pendiente (pedido creado, pago por confirmar)
 *   otro      → /pago/resultado?estado=... (el carrito sigue activo para reintentar)
 */
type Confirmacion = { estado?: string; pedido?: string | null; referencia?: string | null };

const BACKEND = (process.env.NEXT_PUBLIC_BAGISTO_ENDPOINT || "").replace(/\/$/, "");

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const paymentId = params.get("payment_id") ?? params.get("collection_id") ?? "";

  // Sin pago: el cliente volvió sin pagar ("Volver a la tienda").
  if (!/^\d+$/.test(paymentId)) {
    return redirectTo(request, "/pago/resultado?estado=cancelado");
  }

  let data: Confirmacion | null = null;

  try {
    const res = await fetch(
      `${BACKEND}/mercadopago/confirmar?payment_id=${paymentId}`,
      { cache: "no-store", headers: { Accept: "application/json" } },
    );
    data = (await res.json()) as Confirmacion;
  } catch {
    data = null;
  }

  const estado = data?.estado ?? "error";
  const pedido = data?.pedido ?? "";

  if (estado === "aprobado" && pedido) {
    // Sin referencia (backend anterior): página simple que lee la cookie order_id.
    const response = redirectTo(request, data?.referencia ? `/pedido/${data.referencia}` : "/success");
    response.cookies.set(ORDER_ID, pedido, {
      path: "/",
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:" || isHttpsSite(),
    });
    return forgetCart(request, response);
  }

  if (estado === "pendiente") {
    return forgetCart(
      request,
      redirectTo(request, `/pago/resultado?estado=pendiente&pedido=${encodeURIComponent(pedido)}`),
    );
  }

  const destino = ["rechazado", "revision"].includes(estado) ? estado : "error";
  return redirectTo(request, `/pago/resultado?estado=${destino}`);
}

function isHttpsSite() {
  return (process.env.NEXTAUTH_URL || "").startsWith("https://");
}

/** Detrás del Nginx del servidor request.url es http://localhost:3000: usar la URL pública. */
function redirectTo(request: NextRequest, path: string) {
  return NextResponse.redirect(new URL(path, process.env.NEXTAUTH_URL || request.url));
}

/**
 * El carrito ya se convirtió en pedido. Un invitado necesita un token de carrito nuevo
 * (igual que tras un pedido normal, ver useCheckout); un cliente con sesión no.
 */
function forgetCart(request: NextRequest, response: NextResponse) {
  if (request.cookies.get(IS_GUEST)?.value !== "false") {
    response.cookies.delete(GUEST_CART_TOKEN);
    response.cookies.delete(GUEST_CART_ID);
  }
  return response;
}

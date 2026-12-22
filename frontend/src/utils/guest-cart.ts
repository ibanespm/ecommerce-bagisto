import { GUEST_CART_ID, GUEST_CART_TOKEN, IS_GUEST } from "@/utils/constants";
import { getCartToken, setCookie } from "@/utils/getCartToken";
import { encodeJWT } from "@/utils/jwt-cookie";

/**
 * Si el token guardado ya no sirve (el carrito anterior se convirtió en pedido o la sesión
 * venció), la API crea un carrito nuevo y devuelve su token. Hay que guardarlo: si no, cada
 * producto que se agrega cae en otro carrito y parece que reemplaza al anterior.
 */
export function rememberGuestCart(cart: {
  id?: string | number;
  cartToken?: string | null;
  isGuest?: boolean | null;
}) {
  if (!cart.isGuest || !cart.cartToken || !cart.id || cart.cartToken === getCartToken()) return;

  setCookie(
    GUEST_CART_TOKEN,
    encodeJWT({ sessionToken: cart.cartToken, cartId: cart.id, isGuest: true }),
  );
  setCookie(GUEST_CART_ID, String(cart.id));
  setCookie(IS_GUEST, "true");
}

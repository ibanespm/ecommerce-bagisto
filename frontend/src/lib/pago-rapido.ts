/**
 * "Pago rápido": el cliente eligió Mercado Pago en el carrito, así que el checkout
 * selecciona ese método por él y pasa directo a la revisión.
 */
export const MERCADO_PAGO = "mercadopago";
const KEY = "pago_rapido";

export function setPagoRapido(activo: boolean) {
  try {
    if (activo) sessionStorage.setItem(KEY, "1");
    else sessionStorage.removeItem(KEY);
  } catch {
    /* navegador sin almacenamiento: el cliente elige el método a mano */
  }
}

export function esPagoRapido(): boolean {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

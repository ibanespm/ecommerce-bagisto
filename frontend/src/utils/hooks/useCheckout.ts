import { useRef } from "react";
import { useMutation } from "@apollo/client/react";
import type { ErrorLike } from "@apollo/client";
import { useRouter } from "next/navigation";
import { useCustomToast } from "./useToast";
import { useDispatch } from "react-redux";
import {
  clearCart,
} from "@/store/slices/cart-slice";
import { getCartToken, getCookie } from "@utils/getCartToken";
import { isShippingRequired, setCookie } from "@utils/helper";
import { useGuestCartToken } from "./useGuestCartToken";
import { ORDER_ID, IS_GUEST } from "@utils/constants";
import { useCartDetail } from "./useCartDetail";
import {
  CREATE_CHECKOUT_ADDRESS,
  CREATE_CHECKOUT_ORDER,
  CREATE_CHECKOUT_PAYMENT_METHODS,
  CREATE_CHECKOUT_SHIPPING_METHODS,
  GET_CHECKOUT_ADDRESSES,
} from "@/graphql";
import { useAppSelector } from "@/store/hooks";
import {
  CreateCheckoutShippingMethodData,
  CreateCheckoutPaymentMethodResponse,
  CreateCheckoutAddressData,
} from "@/types/checkout/type";

interface PlaceOrderCheckoutOrder {
  id?: string;
  orderId?: string;
  message?: string;
  success?: boolean;
  redirectUrl?: string | null;
}

interface PlaceOrderData {
  createCheckoutOrder: {
    checkoutOrder: PlaceOrderCheckoutOrder;
  };
}

export const useCheckout = () => {
  const router = useRouter();
  const { resetGuestToken } = useGuestCartToken();
  const { showToast } = useCustomToast();
  const dispatch = useDispatch();
  const { getCartDetail } = useCartDetail();
  const cart = useAppSelector((state) => state.cartDetail.cart);
  const cartToken = useRef<string | null>(null);

  const handleMutationError = (error: ErrorLike) => {
    showToast(error.message || "Ocurrió un error", "danger");
  };

  const [saveAddressToCheckout, { loading: isLoadingToSave }] = useMutation<CreateCheckoutAddressData>(
    CREATE_CHECKOUT_ADDRESS,
    {
      refetchQueries: [{ query: GET_CHECKOUT_ADDRESSES }],
      awaitRefetchQueries: true,
      onCompleted: () => {
        showToast("Dirección guardada correctamente", "success");
        if (isShippingRequired(cart)) {
          router.replace("/checkout?step=shipping");
        } else {
          router.replace("/checkout?step=payment");
        }
      },
      onError: handleMutationError,
    },
  );

  const saveCheckoutAddress = async (input: Record<string, unknown>) => {
    const token = getCartToken();
    await saveAddressToCheckout({
      variables: {
        token: token || "",
        ...input,
      },
    });
  };

  const [saveShipping, { loading: isSaving }] = useMutation<CreateCheckoutShippingMethodData>(
    CREATE_CHECKOUT_SHIPPING_METHODS,
    {
      onCompleted: async (response) => {
        const responseData =
          response?.createCheckoutShippingMethod?.checkoutShippingMethod;
        if (responseData?.success) {
          // Se espera: si llegara después de elegir el pago, borraría el método elegido.
          await getCartDetail();
          showToast("Método de envío guardado correctamente", "success");
          router.replace("/checkout?step=payment");
        } else {
          showToast(
            responseData?.message || "No se pudo guardar el método de envío",
            "warning",
          );
        }
      },
      onError: handleMutationError,
    },
  );

  const saveCheckoutShipping = async (shippingMethod: string) => {
    const token = getCartToken();
    await saveShipping({
      variables: {
        token: token || "",
        shippingMethod,
      },
    });
  };

  const [savePayment, { loading: isPaymentLoading }] = useMutation<CreateCheckoutPaymentMethodResponse>(
    CREATE_CHECKOUT_PAYMENT_METHODS,
    {
      onCompleted: (response) => {
        const responseData =
          response?.createCheckoutPaymentMethod?.checkoutPaymentMethod;
        if (responseData?.success) {
          showToast("Método de pago guardado correctamente", "success");
          router.replace("/checkout?step=review");
        } else {
          showToast(
            responseData?.message || "No se pudo guardar el método de pago",
            "warning",
          );
        }
      },
      onError: handleMutationError,
    },
  );

  const saveCheckoutPayment = async (paymentMethod: string) => {
    const token = getCartToken();
    await savePayment({
      variables: {
        token: token || "",
        paymentMethod,
      },
    });
  };

  const [placeOrder, { loading: isPlaceOrder }] = useMutation<PlaceOrderData>(
    CREATE_CHECKOUT_ORDER,
    {
      onCompleted: async (response) => {
        const responseData = response?.createCheckoutOrder?.checkoutOrder;

        // Pasarela con redirección (Mercado Pago): la API NO crea el pedido todavía
        // (orderId vacío, id = id del carrito). El pedido se crea al volver del pago.
        const redirectUrl = responseData?.redirectUrl;
        if (redirectUrl) {
          if (isPaymentGatewayUrl(redirectUrl)) {
            window.location.href = redirectUrl;
          } else {
            showToast("Este método de pago no está disponible. Elige otro.", "warning");
          }
          return;
        }

        const targetOrderId = responseData?.orderId;
        if (responseData?.success && targetOrderId) {
          showToast("¡Pedido realizado con éxito!", "success");
          setCookie(ORDER_ID, targetOrderId);
          // Con el token del carrito, antes de que savePlaceOrder lo renueve.
          const referencia = await fetchOrderReference(targetOrderId, cartToken.current);
          dispatch(clearCart());
          router.replace(referencia ? `/pedido/${referencia}` : "/success");
          return;
        }

        showToast(responseData?.message || "No se pudo realizar el pedido", "warning");
      },
      onError: handleMutationError,
    },
  );

  const savePlaceOrder = async () => {
    const token = getCartToken();
    cartToken.current = token;
    const { data } = await placeOrder({
      variables: {
        token: token || "",
      },
    });

    const checkoutOrder = data?.createCheckoutOrder?.checkoutOrder;
    // Sólo con pedido creado: si va a la pasarela, el carrito debe seguir vivo
    // por si el pago falla y el cliente vuelve a intentarlo.
    if (checkoutOrder?.orderId && !checkoutOrder?.redirectUrl) {
      const isGuest = getCookie(IS_GUEST);
      if (isGuest === "true") {
        await resetGuestToken();
      }
    }
  };

  return {
    isLoadingToSave,
    saveCheckoutAddress,
    isSaving,
    saveCheckoutShipping,
    isPaymentLoading,
    saveCheckoutPayment,
    isPlaceOrder,
    savePlaceOrder,
  };
};

/** Referencia firmada para abrir la constancia (/pedido/{referencia}); null si no se pudo obtener. */
async function fetchOrderReference(pedido: string, token: string | null): Promise<string | null> {
  try {
    const res = await fetch("/api/pedido", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token ?? ""}` },
      body: JSON.stringify({ pedido }),
    });
    return ((await res.json()) as { referencia?: string | null }).referencia ?? null;
  } catch {
    return null;
  }
}

/**
 * Pasarelas a las que se permite enviar al cliente. Otras URLs de redirección
 * (p. ej. las de la tienda Blade de Bagisto o PayU India) no funcionan en esta tienda.
 */
const PAYMENT_GATEWAY_HOSTS = ["mercadopago.com.pe", "mercadopago.com"];

function isPaymentGatewayUrl(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url);
    return (
      protocol === "https:" &&
      PAYMENT_GATEWAY_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`))
    );
  } catch {
    return false;
  }
}

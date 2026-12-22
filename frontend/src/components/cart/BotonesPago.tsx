"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Lock } from "lucide-react";
import LoadingDots from "@components/common/icons/LoadingDots";
import { isCheckout } from "@utils/helper";
import { isObject } from "@utils/type-guards";
import { EMAIL, getLocalStorage } from "@/store/local-storage";
import { MERCADO_PAGO, setPagoRapido } from "@/lib/pago-rapido";
import type { CartSummaryView } from "@/types/cart/type";

/** Botones para pagar desde el carrito: Mercado Pago (principal) y otras formas de pago. */
export default function BotonesPago({
  cart,
  billingAddress,
}: {
  cart: CartSummaryView;
  billingAddress: unknown;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [rapido, setRapido] = useState(true);

  const irAPagar = (conMercadoPago: boolean) => {
    const url = isCheckout(
      cart?.items?.edges ?? [],
      !!cart?.isGuest,
      cart?.customerEmail ?? getLocalStorage(EMAIL),
      isObject(billingAddress),
      cart?.selectedShippingRate != null,
      // Si el método guardado es otro (o quiere cambiarlo), vuelve al paso de pago.
      conMercadoPago && cart?.paymentMethod === MERCADO_PAGO,
    );
    setPagoRapido(conMercadoPago);
    setRapido(conMercadoPago);
    startTransition(() => router.push(url));
  };

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => irAPagar(true)}
        aria-label="Pago rápido y seguro con Mercado Pago"
        className={clsx(
          "flex w-full flex-col items-center gap-1 rounded-md border-2 border-[#009ee3] bg-[#ffe600] px-3 py-2.5 text-[#0a0080] shadow-sm transition hover:brightness-95",
          pending ? "cursor-wait" : "cursor-pointer",
        )}
      >
        {pending && rapido ? (
          <span className="flex h-[52px] items-center">
            <LoadingDots className="bg-[#0a0080]" />
          </span>
        ) : (
          <>
            <span className="flex items-center gap-1.5 text-sm font-bold">
              <Lock size={14} aria-hidden /> Pago rápido y seguro con
            </span>
            <Image src="/image/mercado-pago.png" alt="" width={107} height={28} unoptimized />
          </>
        )}
      </button>
      <p className="text-center text-xs text-neutral-600 dark:text-neutral-300">
        Tarjeta de crédito o débito, Yape y más
      </p>
      <button
        type="button"
        disabled={pending}
        onClick={() => irAPagar(false)}
        className="cursor-pointer py-1 text-center text-sm font-medium text-brand underline dark:text-primary-soft"
      >
        {pending && !rapido ? "Abriendo…" : "Ver otras formas de pago"}
      </button>
    </div>
  );
}

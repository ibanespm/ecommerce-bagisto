"use client";
import { useForm } from "react-hook-form";
import { MappedCheckoutAddress } from "@/types/checkout/type";
import { isObject } from "@/utils/type-guards";
import { useCheckout } from "@utils/hooks/useCheckout";
import { ProceedToCheckout } from "../ProceedToCheckout";
import { correoVisible } from "@/lib/peru";

const addressLine = (a?: MappedCheckoutAddress | null) =>
  [`${a?.firstName ?? ""} ${a?.lastName ?? ""}`.trim(), a?.companyName, a?.address, a?.city, a?.state]
    .filter(Boolean)
    .join(", ");

export default function OrderReview({
  selectedPaymentTitle,
  shippingAddress,
  billingAddress,
  selectedShipping : _selectedShipping,
  selectedShippingRateTitle,
  isShippingRequired,
}: {
  selectedPaymentTitle?: string;
  shippingAddress?: MappedCheckoutAddress | null;
  billingAddress?: MappedCheckoutAddress | null;
  selectedShipping?: string;
  selectedShippingRateTitle?: string;
  isShippingRequired?: boolean;
}) {
  const { isPlaceOrder, savePlaceOrder } = useCheckout();
  const { handleSubmit } = useForm();
  const onSubmit = () => {
    savePlaceOrder();
  };

  return (
    <div className="mt-4 flex-col mb-20 sm:mb-0">
      <div className="relative">
        {isObject(shippingAddress) && (
          <table className="w-full text-left text-base text-gray-500 dark:text-gray-400">
            <tbody>
              <tr>
                <td className="w-[184px] shrink-0 py-4 align-top text-black/60 dark:text-selected-white">Contacto</td>
                <th
                  className="break-words py-4 font-medium text-gray-900 dark:text-white"
                  scope="row"
                >
                  {[billingAddress?.phone, correoVisible(billingAddress?.email)].filter(Boolean).join(" · ")}
                </th>
              </tr>
              <tr>
                <td className="w-[184px] shrink-0 py-4 align-top text-black/60 dark:text-selected-white">Cliente</td>
                <th
                  className="break-words py-4 font-medium text-gray-900 dark:text-white"
                  scope="row"
                >
                  {addressLine(billingAddress)}
                </th>
              </tr>
              {isShippingRequired && (
                <tr>
                  <td className="w-[184px] shrink-0 py-4 align-top text-black/60 dark:text-selected-white">Enviar a</td>
                  <th
                    className="break-words py-4 font-medium text-gray-900 dark:text-white"
                    scope="row"
                  >
                    {addressLine(shippingAddress)}
                  </th>
                </tr>
              )}
              {isShippingRequired && (
                <tr>
                  <td className="w-[184px] shrink-0 py-4 align-top text-black/60 dark:text-selected-white">Entrega</td>
                  <th
                    className="break-words py-4 font-medium text-gray-900 dark:text-white"
                    scope="row"
                  >
                    {selectedShippingRateTitle}
                  </th>
                </tr>
              )}
              <tr>
                <td className="w-[184px] shrink-0 py-4 align-top text-black/60 dark:text-selected-white">Pago</td>
                <th
                  className="break-words py-4 font-medium text-gray-900 dark:text-white"
                  scope="row"
                >
                  {selectedPaymentTitle}
                </th>
              </tr>
            </tbody>
          </table>
        )}
      </div>
      <div className="flex flex-col gap-6">
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="justify-self-end">
            <ProceedToCheckout
              buttonName="Realizar pedido"
              pending={isPlaceOrder}
            />
          </div>
        </form>
      </div>
    </div>
  );
}

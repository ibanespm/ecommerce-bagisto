"use client";

import { Controller, FieldValues, useForm } from "react-hook-form";
import { RadioGroup } from "@heroui/react";
import { useEffect, useRef, useState } from "react";
import { useCustomToast } from "@utils/hooks/useToast";
import { useCheckout } from "@utils/hooks/useCheckout";
import { ProceedToCheckout } from "../ProceedToCheckout";
import { CustomRadio } from "@components/checkout/CustomRadio";
import { useDispatch } from "react-redux";
import { updateCart } from "@/store/slices/cart-slice";
import { esPagoRapido, MERCADO_PAGO, setPagoRapido } from "@/lib/pago-rapido";
import type { CheckoutPaymentMethod } from "@/types/checkout/type";

export default function PaymentMethod({
  selectedPayment,
  methods,
  currentStep,
}: {
  selectedPayment?: string;
  methods?: CheckoutPaymentMethod[];
  currentStep?: string;
}) {
  const { showToast } = useCustomToast();
  const { isPaymentLoading, saveCheckoutPayment } = useCheckout();
  const [isOpen, setIsOpen] = useState(currentStep !== "payment");

  const [prevValues, setPrevValues] = useState({
    currentStep,
    selectedPayment,
  });

  if (
    currentStep !== prevValues.currentStep ||
    selectedPayment !== prevValues.selectedPayment
  ) {
    setPrevValues({ currentStep, selectedPayment });
    if (currentStep === "payment") {
      setIsOpen(false);
    } else if (selectedPayment) {
      setIsOpen(true);
    }
  }

  const ofreceMercadoPago = !!methods?.some((m) => m?.method === MERCADO_PAGO);

  const { handleSubmit, control } = useForm({
    mode: "onSubmit",
    defaultValues: {
      method: selectedPayment || (ofreceMercadoPago ? MERCADO_PAGO : ""),
    },
  });

  const selectedMethodLabelPrior = methods?.find(
    (method) => method?.method === selectedPayment,
  )?.title;

  const dispatch = useDispatch();
  const onSubmit = async (data: FieldValues) => {
    if (!data?.method) {
      showToast("Elige un método de pago", "warning");
      return;
    }
    try {
      const selectedMethod = methods?.find((m) => m?.method === data?.method);
      if (selectedMethod) {
        dispatch(
          updateCart({
            paymentMethod: selectedMethod?.method || "",
            paymentMethodTitle: selectedMethod?.title || "",
          }),
        );
      }
      await saveCheckoutPayment(data.method);
    } catch {
      showToast("No se pudo guardar el método de pago. Inténtalo de nuevo.");
    }
  };

  // Eligió "Pago rápido con Mercado Pago" en el carrito: se guarda por él, una sola vez.
  // Si algo falla queda el formulario normal, con Mercado Pago ya marcado.
  const autoEnviado = useRef(false);
  useEffect(() => {
    if (currentStep !== "payment" || autoEnviado.current || !ofreceMercadoPago || !esPagoRapido()) return;
    autoEnviado.current = true;
    setPagoRapido(false);
    void handleSubmit(onSubmit)();
  });

  const methodForm = (
    <div className="mt-6">
      <form onSubmit={handleSubmit(onSubmit)}>
        <Controller
          control={control}
          name="method"
          render={({ field }) => (
            <RadioGroup
              {...field}
              label=""
              value={field.value ?? ""}
              onValueChange={field.onChange}
            >
              {methods?.map((method) => (
                <CustomRadio
                  key={method?.method}
                  className="my-1 border border-solid border-neutral-300 dark:border-neutral-500"
                  description={method?.description ?? undefined}
                  value={method?.method}
                >
                  <span className="text-neutral-700 dark:text-white">
                    {method?.title}
                  </span>
                </CustomRadio>
              ))}
            </RadioGroup>
          )}
        />

        <div className="my-6 justify-self-end">
          <ProceedToCheckout buttonName="Continuar" pending={isPaymentLoading} />
        </div>
      </form>
    </div>
  );

  if (selectedPayment && isOpen) {
    return (
      <>
        <div className="mt-4 justify-between hidden sm:flex">
          <div className="flex">
            <p className="w-auto text-base font-normal text-black/60 dark:text-selected-white sm:w-[192px]">
              Método de pago
            </p>
            <p className="text-base font-normal">{selectedMethodLabelPrior}</p>
          </div>

          <button
            onClick={() => setIsOpen(false)}
            className="cursor-pointer text-base font-normal text-black/60 underline dark:text-selected-white"
          >
            Cambiar
          </button>
        </div>
        <div className="mt-4 flex sm:hidden justify-between relative">
          <div className="flex justify-between flex-1 wrap">
            <p className="w-auto text-base font-normal text-black/60 dark:text-selected-white sm:w-[192px]">
              Método de pago
            </p>
            <p className="text-base font-normal">{selectedMethodLabelPrior}</p>
          </div>

          <button
            onClick={() => setIsOpen(false)}
            className="cursor-pointer absolute right-0 text-base font-normal text-black/60 underline dark:text-selected-white"
            style={{ top: "-36px" }}
          >
            Cambiar
          </button>
        </div>
      </>
    );
  }

  return methodForm;
}

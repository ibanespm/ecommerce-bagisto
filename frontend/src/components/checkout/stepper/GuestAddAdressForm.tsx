"use client";
import { FC, useState, useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { MappedCheckoutAddress, CreateCheckoutAddressVariables } from "@/types/checkout/type";
import { EMAIL, getLocalStorage, setLocalStorage } from "@/store/local-storage";
import { EMAIL_REGEX, IS_VALID_ADDRESS, IS_VALID_INPUT } from "@/utils/constants";
import { isObject } from "@/utils/type-guards";
import { useCheckout } from "@utils/hooks/useCheckout";
import Link from "next/link";
import InputText from "@components/common/form/Input";
import Select from "@components/common/form/Select";
import {
  DEPARTAMENTOS,
  PAIS,
  correoDeRelleno,
  correoVisible,
  limpiarTelefono,
  validarTelefono,
} from "@/lib/peru";
import { ProceedToCheckout } from "./ProceedToCheckout";
import CheckBox from "@components/theme/ui/element/Checkbox";
import { useDispatch } from "react-redux";
import { setCheckoutAddresses } from "@/store/slices/cart-slice";
import { createCustomerAddressAction } from "@/utils/actions";
import { useAppSelector } from "@/store/hooks";
import { AddressDataTypes } from "@/types/types";

interface AddressValues {
  email: string;
  firstName: string;
  lastName: string;
  /** DNI o RUC para el comprobante: se guarda en el campo "empresa" de Bagisto. */
  companyName: string;
  address: string;
  state: string;
  city: string;
  phone: string;
}

interface GuestAddressFormValues {
  billing: AddressValues;
  shipping: AddressValues;
  useForShipping: boolean;
}

const toFormValues = (a: MappedCheckoutAddress | null | undefined, email: string | null): AddressValues => ({
  email: correoVisible(a?.email ?? email),
  firstName: a?.firstName || "",
  lastName: a?.lastName || "",
  companyName: a?.companyName || "",
  address: a?.address || "",
  state: DEPARTAMENTOS.includes(a?.state ?? "") ? (a?.state as string) : "",
  city: a?.city || "",
  phone: a?.phone || "",
});

export const GuestAddAdressForm: FC<{
  billingAddress?: MappedCheckoutAddress | null;
  shippingAddress?: MappedCheckoutAddress | null;
  currentStep?: string;
}> = ({
  billingAddress: initialBilling,
  shippingAddress: initialShipping,
  currentStep,
}) => {
    const email = getLocalStorage(EMAIL);
    const dispatch = useDispatch();
    const isAuthenticated = useAppSelector((state) => state.user.isAuthenticated);
    const [isOpen, setIsOpen] = useState(currentStep !== "address");

    const [billingAddress, setBillingAddress] = useState<MappedCheckoutAddress | null>(
      initialBilling ?? null
    );
    const [shippingAddress, setShippingAddress] =
      useState<MappedCheckoutAddress | null>(initialShipping ?? null);

    const [prevStep, setPrevStep] = useState(currentStep);
    if (currentStep !== prevStep) {
      setPrevStep(currentStep);
      setIsOpen(currentStep !== "address" && isObject(shippingAddress) && isObject(billingAddress));
    }


    const {
      register,
      control,
      handleSubmit,
      reset,
      formState: { errors },
    } = useForm<GuestAddressFormValues>({
      mode: "onSubmit",
      defaultValues: {
        billing: toFormValues(billingAddress, email),
        shipping: toFormValues(shippingAddress, email),
        useForShipping: true,
      },
    });

    useEffect(() => {
      if (initialBilling || initialShipping) {
        const billing = initialBilling ?? null;
        const shipping = initialShipping ?? null;
        requestAnimationFrame(() => {
          setBillingAddress(billing);
          setShippingAddress(shipping);
          setIsOpen(currentStep !== "address" && isObject(shipping) && isObject(billing));
        });

        reset({
          billing: toFormValues(initialBilling, email),
          shipping: toFormValues(initialShipping, email),
          useForShipping: true,
        });
      }
    }, [initialBilling, initialShipping, reset, email]);

    const { isLoadingToSave, saveCheckoutAddress } = useCheckout();

    const watchUseForShipping = useWatch({
      control,
      name: "useForShipping",
      defaultValue: true,
    });

    const addGuestAddress = async (data: GuestAddressFormValues) => {
      const useForShipping = Boolean(data.useForShipping);
      const complete = (a: AddressValues, correo: string): MappedCheckoutAddress => {
        const phone = limpiarTelefono(a.phone);
        return {
          ...a,
          phone,
          email: correo || correoDeRelleno(phone),
          companyName: a.companyName || "",
          country: PAIS,
          postcode: "",
        };
      };

      const correo = data.billing.email.trim();
      const billing = complete(data.billing, correo);
      const shipping = useForShipping ? billing : complete(data.shipping, correo);

      const payload: CreateCheckoutAddressVariables = {
        billingFirstName: billing.firstName,
        billingLastName: billing.lastName,
        billingEmail: billing.email,
        billingAddress: billing.address,
        billingCity: billing.city,
        billingCountry: billing.country,
        billingState: billing.state,
        billingPostcode: billing.postcode,
        billingPhoneNumber: billing.phone,
        billingCompanyName: billing.companyName || "",
        useForShipping,
      };

      if (!useForShipping) {
        payload.shippingFirstName = shipping.firstName;
        payload.shippingLastName = shipping.lastName;
        payload.shippingEmail = shipping.email;
        payload.shippingAddress = shipping.address;
        payload.shippingCity = shipping.city;
        payload.shippingCountry = shipping.country;
        payload.shippingState = shipping.state;
        payload.shippingPostcode = shipping.postcode;
        payload.shippingPhoneNumber = shipping.phone;
        payload.shippingCompanyName = "";
      }

      try {
        setLocalStorage(EMAIL, correo);
        await saveCheckoutAddress(payload as unknown as Record<string, unknown>);

        if (isAuthenticated) {
          for (const a of useForShipping ? [billing] : [billing, shipping]) {
            await createCustomerAddressAction({
              firstName: a.firstName,
              lastName: a.lastName,
              address1: a.address,
              country: a.country,
              state: a.state,
              city: a.city,
              postcode: a.postcode,
              phone: a.phone,
              defaultAddress: false,
            });
          }
        }

        dispatch(
          setCheckoutAddresses({
            billing: billing as AddressDataTypes,
            shipping: shipping as AddressDataTypes,
          }),
        );
        setBillingAddress(billing);
        setShippingAddress(shipping);
        setIsOpen(true);
      } catch (error) {
        console.error("Failed to save checkout address", error);
      }
    };

    /** Campos de una dirección. Sólo se pide lo necesario para entregar y contactar. */
    const renderFields = (group: "billing" | "shipping") => {
      const err = errors?.[group];
      const isBilling = group === "billing";
      return (
        <>
          <InputText
            {...register(`${group}.firstName`, {
              required: "El nombre es obligatorio",
              pattern: { value: IS_VALID_INPUT, message: "Nombre no válido" },
            })}
            autoComplete={isBilling ? "given-name" : "off"}
            className="col-span-6 mb-4 xxs:col-span-3"
            errorMsg={err?.firstName?.message}
            label="Nombres"
            labelPlacement="outside"
            placeholder="Ingresa tus nombres"
            size="md"
          />
          <InputText
            {...register(`${group}.lastName`, {
              required: "El apellido es obligatorio",
              pattern: { value: IS_VALID_INPUT, message: "Apellido no válido" },
            })}
            autoComplete={isBilling ? "family-name" : "off"}
            className="col-span-6 mb-4 xxs:col-span-3"
            errorMsg={err?.lastName?.message}
            label="Apellidos"
            labelPlacement="outside"
            placeholder="Ingresa tus apellidos"
            size="md"
          />
          <InputText
            {...register(`${group}.phone`, {
              required: "El celular es obligatorio",
              validate: validarTelefono,
            })}
            type="tel"
            inputMode="tel"
            autoComplete={isBilling ? "tel" : "off"}
            className={isBilling ? "col-span-6 mb-4 xxs:col-span-3" : "col-span-6 mb-4"}
            errorMsg={err?.phone?.message}
            label="Celular (WhatsApp)"
            labelPlacement="outside"
            placeholder="Ej.: 987 654 321"
            size="md"
          />
          {isBilling && (
            <InputText
              {...register("billing.companyName", {
                pattern: { value: /^(\d{8}|\d{9}|\d{11})?$/, message: "DNI (8 dígitos) o RUC (11)" },
              })}
              inputMode="numeric"
              className="col-span-6 mb-4 xxs:col-span-3"
              errorMsg={err?.companyName?.message}
              label="DNI o RUC (opcional)"
              labelPlacement="outside"
              placeholder="Para tu comprobante"
              showAsterisk={false}
              size="md"
            />
          )}
          <Select
            {...register(`${group}.state`, { required: "Elige el departamento" })}
            className="col-span-6 mb-4 xxs:col-span-3"
            errorMsg={err?.state?.message}
            label="Departamento"
            options={DEPARTAMENTOS}
          />
          <InputText
            {...register(`${group}.city`, {
              required: "El distrito es obligatorio",
              pattern: { value: IS_VALID_ADDRESS, message: "Distrito no válido" },
            })}
            className="col-span-6 mb-4 xxs:col-span-3"
            errorMsg={err?.city?.message}
            label="Distrito o ciudad"
            labelPlacement="outside"
            placeholder="Ej.: Miraflores"
            size="md"
          />
          <InputText
            {...register(`${group}.address`, {
              required: "La dirección es obligatoria",
              pattern: { value: IS_VALID_ADDRESS, message: "Dirección no válida" },
            })}
            autoComplete={isBilling ? "street-address" : "off"}
            className="col-span-6 mb-4"
            errorMsg={err?.address?.message}
            label="Dirección"
            labelPlacement="outside"
            placeholder="Calle, número y referencia"
            size="md"
          />
          {isBilling && (
            <InputText
              {...register("billing.email", {
                validate: (v) => !v.trim() || EMAIL_REGEX.test(v.trim()) || "Correo no válido",
              })}
              type="email"
              inputMode="email"
              autoComplete="email"
              className="col-span-6 mb-4"
              errorMsg={err?.email?.message}
              label="Correo (opcional)"
              labelPlacement="outside"
              placeholder="Para enviarte el detalle de tu pedido"
              showAsterisk={false}
              size="md"
            />
          )}
        </>
      );
    };

    const showSummary = isObject(shippingAddress) && isObject(billingAddress);

    if (showSummary && isOpen) {
      return (
        <>
          <div className="mt-4  items-start  hidden sm:flex">
            <div className="flex flex-col justify-between w-full">
              <AddressSummaryRow
                label="Tus datos"
                address={billingAddress}
                rowClassName="flex"
              />
              <AddressSummaryRow
                label="Entrega"
                address={shippingAddress}
                rowClassName="flex"
              />
            </div>

            <button
              onClick={() => {
                setIsOpen(false);
              }}
              className="cursor-pointer text-base font-normal text-black/[60%] underline dark:text-selected-white"
            >
              Cambiar
            </button>
          </div>
          <div className="mt-4 flex sm:hidden items-start justify-between relative">
            <div className="flex flex-col justify-between w-full">
              <AddressSummaryRow
                label="Tus datos"
                address={billingAddress}
                rowClassName="flex justify-between flex-1 wrap"
              />
              <AddressSummaryRow
                label="Entrega"
                address={shippingAddress}
                rowClassName="flex justify-between flex-1 wrap"
              />
            </div>

            <button
              onClick={() => {
                setIsOpen(false);
              }}
              className="cursor-pointer absolute right-0 text-base font-normal text-black/[60%] underline dark:text-selected-white"
              style={{ top: "-36px" }}
            >
              Cambiar
            </button>
          </div>
        </>
      );
    }

    return (
      <form className="my-5" onSubmit={handleSubmit(addGuestAddress)}>
        {!isAuthenticated && (
          <p className="text-sm text-black/60 dark:text-selected-white">
            Compra sin registrarte. ¿Ya tienes una cuenta?{" "}
            <Link className="text-primary underline" href="/customer/login">
              Inicia sesión
            </Link>
          </p>
        )}
        <div className="my-6 grid grid-cols-6 gap-4">
          {renderFields("billing")}
          <CheckBox
            className="col-span-6 mt-3"
            defaultValue={watchUseForShipping}
            id="useForShipping"
            label="Entregar a mi nombre y en esta dirección"
            {...register("useForShipping")}
          />
        </div>

        {!watchUseForShipping && (
          <div className="my-7 grid grid-cols-6 gap-4">{renderFields("shipping")}</div>
        )}

        <div className="justify-self-end">
          <ProceedToCheckout buttonName="Siguiente" pending={isLoadingToSave} />
        </div>
      </form>
    );
  };

function AddressSummaryRow({
  label,
  address,
  rowClassName,
}: {
  label: string;
  address: MappedCheckoutAddress | null;
  rowClassName: string;
}) {
  return (
    <div className={rowClassName}>
      <p className="w-[184px] text-base font-normal text-black/60 dark:text-selected-white">
        {label}
      </p>
      <div className="block cursor-pointer rounded-xl p-2 max-sm:rounded-lg">
        <div className="flex flex-col">
          <p className="text-base font-medium">
            {`${address?.firstName || ""} ${address?.lastName || ""}`}
          </p>
          <p className="text-base font-medium text-zinc-500">
            {`${address?.companyName || ""}`}
          </p>
        </div>
        <p className="mt-2 text-sm text-zinc-500 max-md:mt-2 max-sm:mt-0">
          {address?.address || ""}
        </p>
        <p className="text-zinc-500">
          {[address?.city, address?.state].filter(Boolean).join(", ")}
        </p>
        <p className="mt-2 text-sm text-zinc-500 max-md:mt-2 max-sm:mt-0">
          {`T: ${address?.phone || ""}`}
        </p>
      </div>
    </div>
  );
}
"use client";
import { FC, useState, useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { MappedCheckoutAddress, CreateCheckoutAddressVariables } from "@/types/checkout/type";
import { EMAIL, getLocalStorage } from "@/store/local-storage";
import { IS_VALID_ADDRESS, IS_VALID_INPUT } from "@/utils/constants";
import { isObject } from "@/utils/type-guards";
import { useCheckout } from "@utils/hooks/useCheckout";
import InputText from "@components/common/form/Input";
import { ProceedToCheckout } from "./ProceedToCheckout";
import CheckBox from "@components/theme/ui/element/Checkbox";
import { useDispatch } from "react-redux";
import { setCheckoutAddresses } from "@/store/slices/cart-slice";
import { createCustomerAddressAction } from "@/utils/actions";
import { useAppSelector } from "@/store/hooks";
import { AddressDataTypes } from "@/types/types";

interface GuestAddressFormValues {
  billing: {
    email: string;
    firstName: string;
    lastName: string;
    companyName: string;
    address: string;
    country: string;
    state: string;
    city: string;
    postcode: string;
    phone: string;
  };
  shipping: {
    email: string;
    firstName: string;
    lastName: string;
    companyName: string;
    address: string;
    country: string;
    state: string;
    city: string;
    postcode: string;
    phone: string;
  };
  useForShipping: boolean;
}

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
        billing: {
          email: billingAddress?.email ?? email ?? "",
          firstName: billingAddress?.firstName || "",
          lastName: billingAddress?.lastName || "",
          companyName: billingAddress?.companyName || "",
          address: billingAddress?.address || "",
          country: billingAddress?.country || "",
          state: billingAddress?.state || "",
          city: billingAddress?.city || "",
          postcode: billingAddress?.postcode || "",
          phone: billingAddress?.phone || "",
        },
        shipping: {
          email: shippingAddress?.email ?? email ?? "",
          firstName: shippingAddress?.firstName || "",
          lastName: shippingAddress?.lastName || "",
          companyName: shippingAddress?.companyName || "",
          address: shippingAddress?.address || "",
          country: shippingAddress?.country || "",
          state: shippingAddress?.state || "",
          city: shippingAddress?.city || "",
          postcode: shippingAddress?.postcode || "",
          phone: shippingAddress?.phone || "",
        },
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
          billing: {
            email: initialBilling?.email ?? email ?? "",
            firstName: initialBilling?.firstName || "",
            lastName: initialBilling?.lastName || "",
            companyName: initialBilling?.companyName || "",
            address: initialBilling?.address || "",
            country: initialBilling?.country || "",
            state: initialBilling?.state || "",
            city: initialBilling?.city || "",
            postcode: initialBilling?.postcode || "",
            phone: initialBilling?.phone || "",
          },
          shipping: {
            email: initialShipping?.email ?? email ?? "",
            firstName: initialShipping?.firstName || "",
            lastName: initialShipping?.lastName || "",
            companyName: initialShipping?.companyName || "",
            address: initialShipping?.address || "",
            country: initialShipping?.country || "",
            state: initialShipping?.state || "",
            city: initialShipping?.city || "",
            postcode: initialShipping?.postcode || "",
            phone: initialShipping?.phone || "",
          },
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
      const billing = data?.billing;
      const shipping = data?.shipping;

      const useForShipping = Boolean(data.useForShipping);
      const shippingSource = useForShipping ? billing : shipping;

      const cleanPhone = (phoneStr: string): string => {
        if (!phoneStr) return "";
        const digits = phoneStr.replace(/\D/g, "");
        return digits.slice(-10);
      };

      const cleanBillingPhone = cleanPhone(billing.phone || "");
      const cleanShippingPhone = cleanPhone(shippingSource.phone || "");

      const payload: CreateCheckoutAddressVariables = {
        billingFirstName: billing.firstName,
        billingLastName: billing.lastName,
        billingEmail: billing.email ?? email ?? "",
        billingAddress: billing.address,
        billingCity: billing.city,
        billingCountry: billing.country || "IN",
        billingState: billing.state || "UP",
        billingPostcode: billing.postcode,
        billingPhoneNumber: cleanBillingPhone,
        billingCompanyName: billing.companyName || "",
        useForShipping,
      };

      if (!useForShipping) {
        payload.shippingFirstName = shipping.firstName;
        payload.shippingLastName = shipping.lastName;
        payload.shippingEmail = shipping.email ?? email ?? "";
        payload.shippingAddress = shipping.address;
        payload.shippingCity = shipping.city;
        payload.shippingCountry = shipping.country;
        payload.shippingState = shipping.state;
        payload.shippingPostcode = shipping.postcode;
        payload.shippingPhoneNumber = cleanPhone(shipping.phone || "");
        payload.shippingCompanyName = shipping.companyName || "";
      }

      try {
        await saveCheckoutAddress(payload as unknown as Record<string, unknown>);

        if (isAuthenticated) {
            const addressInput = {
                firstName: billing.firstName,
                lastName: billing.lastName,
                address1: billing.address,
                country: billing.country,
                state: billing.state,
                city: billing.city,
                postcode: billing.postcode,
                phone: cleanBillingPhone,
                defaultAddress: false
            };
            await createCustomerAddressAction(addressInput);
            
            if (!useForShipping) {
                const shippingAddressInput = {
                    firstName: shipping.firstName,
                    lastName: shipping.lastName,
                    address1: shipping.address,
                    country: shipping.country,
                    state: shipping.state,
                    city: shipping.city,
                    postcode: shipping.postcode,
                    phone: cleanShippingPhone,
                    defaultAddress: false
                };
                await createCustomerAddressAction(shippingAddressInput);
            }
        }
        dispatch(
          setCheckoutAddresses({
            billing: {
              ...billing,
              phone: cleanBillingPhone,
              email: billing.email ?? email ?? "",
            } as AddressDataTypes,
            shipping: {
              ...shippingSource,
              phone: cleanShippingPhone,
              email: shippingSource.email ?? email ?? "",
            } as AddressDataTypes,
          })
        );
        setBillingAddress({
          ...billing,
          phone: cleanBillingPhone,
          email: billing.email ?? email ?? "",
        } as MappedCheckoutAddress);

        setShippingAddress({
          ...shippingSource,
          phone: cleanShippingPhone,
          email: shippingSource.email ?? email ?? "",
        } as MappedCheckoutAddress);

        setIsOpen(true);
      } catch (error) {
        console.error("Failed to save checkout address", error);
      }
    };

    const showSummary = isObject(shippingAddress) && isObject(billingAddress);

    if (showSummary && isOpen) {
      return (
        <>
          <div className="mt-4  items-start  hidden sm:flex">
            <div className="flex flex-col justify-between w-full">
              <AddressSummaryRow
                label="Dirección de facturación"
                address={billingAddress}
                rowClassName="flex"
              />
              <AddressSummaryRow
                label="Dirección de envío"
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
                label="Dirección de facturación"
                address={billingAddress}
                rowClassName="flex justify-between flex-1 wrap"
              />
              <AddressSummaryRow
                label="Dirección de envío"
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
        <div className="my-7 grid grid-cols-6 gap-4">
          <InputText
            {...register("billing.firstName", {
              required: "El nombre es obligatorio",
              pattern: {
                value: IS_VALID_INPUT,
                message: "Nombre no válido",
              },
            })}
            className="col-span-6 xxs:col-span-3 mb-4"
            errorMsg={errors?.billing?.firstName?.message}
            label="Nombres"
            labelPlacement="outside"
            placeholder="Ingresa tus nombres"
            size="md"
          />
          <InputText
            {...register("billing.lastName", {
              required: "El apellido es obligatorio",
              pattern: {
                value: IS_VALID_INPUT,
                message: "Apellido no válido",
              },
            })}
            className="col-span-6 xxs:col-span-3 mb-4"
            errorMsg={errors?.billing?.lastName?.message}
            label="Apellidos"
            labelPlacement="outside"
            placeholder="Ingresa tus apellidos"
            size="md"
          />
          <InputText
            {...register("billing.companyName", {
              pattern: {
                value: IS_VALID_INPUT,
                message: "Nombre de empresa no válido",
              },
            })}
            className="col-span-6 mb-2"
            errorMsg={errors?.billing?.companyName?.message}
            label="Empresa"
            labelPlacement="outside"
            placeholder="Ingresa el nombre de la empresa"
            showAsterisk={false}
            size="md"
          />
          <InputText
            {...register("billing.address", {
              required: "La dirección es obligatoria",
              pattern: {
                value: IS_VALID_ADDRESS,
                message: "Dirección no válida",
              },
            })}
            className="col-span-6 mb-4"
            errorMsg={errors?.billing?.address?.message}
            label="Dirección"
            labelPlacement="outside"
            placeholder="Ingresa tu dirección"
            size="md"
          />
          <InputText
            {...register("billing.country", {
              required: "El país es obligatorio",
            })}
            className="col-span-6 xxs:col-span-3 mb-4"
            errorMsg={errors?.billing?.country?.message}
            label="País"
            labelPlacement="outside"
            placeholder="Ingresa el país"
            size="md"
          />
          <InputText
            {...register("billing.state", {
              required: "El departamento es obligatorio",
            })}
            className="col-span-6 xxs:col-span-3 mb-4"
            errorMsg={errors?.billing?.state?.message}
            label="Departamento"
            labelPlacement="outside"
            placeholder="Ingresa el departamento"
            size="md"
          />
          <InputText
            {...register("billing.city", {
              required: "La ciudad es obligatoria",
              pattern: {
                value: IS_VALID_INPUT,
                message: "Ciudad no válida",
              },
            })}
            className="col-span-6 xxs:col-span-3 mb-4"
            errorMsg={errors?.billing?.city?.message}
            label="Ciudad"
            labelPlacement="outside"
            placeholder="Ingresa la ciudad"
            size="md"
          />
          <InputText
            {...register("billing.postcode", {
              required: "El código postal es obligatorio",
              pattern: {
                value: IS_VALID_INPUT,
                message: "Código postal no válido",
              },
            })}
            className="col-span-6 xxs:col-span-3 mb-4"
            errorMsg={errors?.billing?.postcode?.message}
            label="Código postal"
            labelPlacement="outside"
            placeholder="Ingresa el código postal"
            size="md"
          />
          <InputText
            {...register("billing.phone", {
              required: "El teléfono es obligatorio",
              validate: (value) => {
                const isValidFormat = /^\+?[0-9\s\-()]+$/.test(value);
                if (!isValidFormat) {
                  return "Ingresa un número de teléfono válido";
                }
                const digits = value.replace(/\D/g, "");
                if (digits.length < 9) {
                  return "El número de teléfono debe tener al menos 9 dígitos";
                }
                return true;
              },
            })}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className="col-span-6"
            errorMsg={errors?.billing?.phone?.message}
            label="Teléfono"
            labelPlacement="outside"
            placeholder="Ingresa tu número de teléfono"
            size="md"
          />
          <CheckBox
            className="col-span-6 mt-3"
            defaultValue={watchUseForShipping}
            id="useForShipping"
            label="La dirección de facturación es la misma que la de envío"
            {...register("useForShipping")}
          />
        </div>

        {!watchUseForShipping && (
          <div className="my-7 grid grid-cols-6 gap-4">
            <InputText
              {...register("shipping.firstName", {
                required: "El nombre es obligatorio",
                pattern: {
                  value: IS_VALID_INPUT,
                  message: "Nombre no válido",
                },
              })}
              className="col-span-3 mb-4"
              errorMsg={errors?.shipping?.firstName?.message}
              label="Nombres"
              labelPlacement="outside"
              placeholder="Ingresa tus nombres"
              size="md"
            />
            <InputText
              {...register("shipping.lastName", {
                required: "El apellido es obligatorio",
                pattern: {
                  value: IS_VALID_INPUT,
                  message: "Apellido no válido",
                },
              })}
              className="col-span-3 mb-4"
              errorMsg={errors?.shipping?.lastName?.message}
              label="Apellidos"
              labelPlacement="outside"
              placeholder="Ingresa tus apellidos"
              size="md"
            />
            <InputText
              {...register("shipping.companyName", {
                pattern: {
                  value: IS_VALID_INPUT,
                  message: "Nombre de empresa no válido",
                },
              })}
              className="col-span-6 mb-4"
              errorMsg={errors?.shipping?.companyName?.message}
              label="Empresa"
              labelPlacement="outside"
              placeholder="Ingresa el nombre de la empresa"
              showAsterisk={false}
              size="md"
            />
            <InputText
              {...register("shipping.address", {
                required: "La dirección es obligatoria",
                pattern: {
                  value: IS_VALID_ADDRESS,
                  message: "Dirección no válida",
                },
              })}
              className="col-span-6 mb-4"
              errorMsg={errors?.shipping?.address?.message}
              label="Dirección"
              labelPlacement="outside"
              placeholder="Ingresa tu dirección"
              size="md"
            />
            <InputText
              {...register("shipping.country", {
                required: "El país es obligatorio",
              })}
              className="col-span-3 mb-4"
              errorMsg={errors?.shipping?.country?.message}
              label="País"
              labelPlacement="outside"
              placeholder="Ingresa el país"
              size="md"
            />
            <InputText
              {...register("shipping.state", {
                required: "El departamento es obligatorio",
              })}
              className="col-span-3 mb-4"
              errorMsg={errors?.shipping?.state?.message}
              label="Departamento"
              labelPlacement="outside"
              placeholder="Ingresa el departamento"
              size="md"
            />
            <InputText
              {...register("shipping.city", {
                required: "La ciudad es obligatoria",
                pattern: {
                  value: IS_VALID_INPUT,
                  message: "Ciudad no válida",
                },
              })}
              className="col-span-3 mb-4"
              errorMsg={errors?.shipping?.city?.message}
              label="Ciudad"
              labelPlacement="outside"
              placeholder="Ingresa la ciudad"
              size="md"
            />
            <InputText
              {...register("shipping.postcode", {
                required: "El código postal es obligatorio",
                pattern: {
                  value: IS_VALID_INPUT,
                  message: "Código postal no válido",
                },
              })}
              className="col-span-3 mb-4"
              errorMsg={errors?.shipping?.postcode?.message}
              label="Código postal"
              labelPlacement="outside"
              placeholder="Ingresa el código postal"
              size="md"
            />
            <InputText
              {...register("shipping.phone", {
                required: "El teléfono es obligatorio",
                validate: (value) => {
                  const isValidFormat = /^\+?[0-9\s\-()]+$/.test(value);
                  if (!isValidFormat) {
                    return "Ingresa un número de teléfono válido";
                  }
                  const digits = value.replace(/\D/g, "");
                  if (digits.length < 9) {
                    return "El número de teléfono debe tener al menos 9 dígitos";
                  }
                  return true;
                },
              })}
              className="col-span-6"
              errorMsg={errors?.shipping?.phone?.message}
              label="Teléfono"
              labelPlacement="outside"
              placeholder="Ingresa tu número de teléfono"
              size="md"
            />
          </div>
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
          {`${address?.address || ""}, ${address?.postcode || ""}`}
        </p>
        <p className="text-zinc-500">
          {address?.city || ""} {address?.state || ""},{address?.country || ""}
        </p>
        <p className="mt-2 text-sm text-zinc-500 max-md:mt-2 max-sm:mt-0">
          {`T: ${address?.phone || ""}`}
        </p>
      </div>
    </div>
  );
}
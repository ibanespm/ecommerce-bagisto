"use client";

import { FC, JSX } from "react";
import { OptionDataTypes } from "@/types/types";
import { ThemeCustomizationTranslationNode } from "@/types/theme/theme-customization";
import { usePathname } from "next/navigation";
import { safeParse } from "@utils/helper";
import { Truck, ShieldCheck, CreditCard, Headset, BadgeCheck } from "lucide-react";

export interface ServiceContentDataTypes {
  name?: string;
  serviceData: ThemeCustomizationTranslationNode[];
}

export interface ServiceContenRenderTypes {
  serviceList: {
    options: OptionDataTypes;
  };
}

const ServiceContent: FC<ServiceContentDataTypes> = ({ serviceData }) => {
  const pathname = usePathname();

  if (
    pathname === "/customer/login" ||
    pathname === "/customer/register" ||
    pathname === "/customer/forget-password"
  ) {
    return null;
  }

  return (
    <div className="mx-auto mt-10 w-full max-w-screen-2xl px-4 pb-24 lg:pb-12 lg:px-6">
      {serviceData?.slice(0, 1)?.map((service, index: number) => {
        const options =
          (typeof service.options === "string"
            ? safeParse<OptionDataTypes>(service.options)
            : service.options) as OptionDataTypes | undefined;

        return options ? (
          <ServiceCarouselRender key={index} serviceList={{ options }} />
        ) : null;
      })}
    </div>
  );
};

const iconMapping: Record<string, JSX.Element> = {
  "icon-truck": <Truck size={26} />,
  "icon-product": <ShieldCheck size={26} />,
  "icon-dollar-sign": <CreditCard size={26} />,
  "icon-support": <Headset size={26} />,
};

const ServiceCarouselRender: FC<ServiceContenRenderTypes> = ({
  serviceList,
}) => {
  const { options } = serviceList;
  const { services } = options;

  const socialKeywords = ["facebook", "instagram", "twitter", "x"];
  const filteredServices = services?.filter(
    (service) => !socialKeywords.includes(service.title?.toLowerCase())
  );

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
      {filteredServices?.map((list, index: number) => {
        const iconKey = list?.service_icon;
        return (
          <div
            key={index}
            className="flex items-center gap-3 rounded-lg border border-brand/10 bg-brand-soft/60 p-4 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-brand/10 dark:border-neutral-700 dark:bg-neutral-800"
          >
            <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
              {iconMapping[iconKey] ?? <BadgeCheck size={26} />}
            </span>
            <div className="min-w-0">
              {list.title && <p className="text-sm font-bold text-brand-dark dark:text-white">{list.title}</p>}
              <p className="text-xs text-neutral-600 dark:text-neutral-300">{list.description}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ServiceContent;

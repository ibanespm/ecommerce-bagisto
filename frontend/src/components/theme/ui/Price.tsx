import { CURRENCY_CODE } from "@/utils/constants";
export const Price = ({
  amount,
  className,
  currencyCode = CURRENCY_CODE,
  ...rest
}: {
  amount: string | number | undefined;
  className?: string;
  currencyCode?: string;
} & React.ComponentProps<"p">) => (
  <p className={className} suppressHydrationWarning={true} {...rest}>
    {`${new Intl.NumberFormat('es-PE', {
      style: "currency",
      currency: currencyCode,
      currencyDisplay: "narrowSymbol",
    }).format(parseFloat(String(amount ?? 0)))}`}
  </p>
);

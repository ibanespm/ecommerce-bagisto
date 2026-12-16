import { ShoppingCartIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";

export default function OpenCart({
  className,
  quantity,
}: {
  className?: string;
  quantity?: number | string;
}) {
  return (
    <div
      className="relative flex items-center justify-center rounded-md border-0 transition hover:scale-105 lg:h-11 lg:w-11"
      // Estilos en línea: no dependen de que el CSS nuevo esté cargado en el navegador.
      style={{ background: "#ffffff", color: "var(--color-brand)", boxShadow: "0 4px 12px rgba(0,0,0,.18)", minWidth: 40, minHeight: 40 }}
    >
      <ShoppingCartIcon className={clsx("h-5 w-5 lg:h-6 lg:w-6 lg:stroke-2", className)} />

      {quantity ? (
        <div 
        className="absolute -right-2 -top-1 flex h-4 min-w-[16px] max-w-[34px] items-center justify-center rounded-[100px] bg-[#5A8EFF] px-1 text-center font-outfit text-xs font-medium leading-[16px] text-white lg:left-[35px] lg:right-auto lg:top-[-7px] lg:h-[16px] lg:w-[16px] lg:rounded-full lg:bg-tertiary lg:text-11 lg:ring-2 lg:ring-white"
        >
          {quantity}
        </div>
      ) : null}
    </div>
  );
}
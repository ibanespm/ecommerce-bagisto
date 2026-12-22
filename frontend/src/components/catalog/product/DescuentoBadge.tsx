import { Flame } from "lucide-react";
import clsx from "clsx";

/** Porcentaje de descuento con llama, igual en toda la tienda. */
export default function DescuentoBadge({
  percent,
  size = "md",
}: {
  percent: number;
  size?: "sm" | "md" | "lg";
}) {
  if (percent <= 0) return null;
  return (
    <span
      aria-label={`${percent}% de descuento`}
      className={clsx(
        "inline-flex shrink-0 items-center rounded-full bg-gradient-to-r from-[#d3121f] to-[#e8500a] font-extrabold leading-none text-white",
        size === "sm" && "gap-0.5 px-1.5 py-0.5 text-[11px]",
        size === "md" && "gap-1 px-2.5 py-1.5 text-sm shadow-md",
        size === "lg" && "gap-1 px-3 py-1.5 text-base shadow-md",
      )}
    >
      <Flame size={size === "sm" ? 11 : 16} className="fill-[#ffd43b] text-[#ffd43b]" aria-hidden />-{percent}%
    </span>
  );
}

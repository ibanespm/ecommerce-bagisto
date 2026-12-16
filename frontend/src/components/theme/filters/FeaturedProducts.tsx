import Link from "next/link";
import { Flame } from "lucide-react";
import { GET_FILTER_PRODUCTS } from "@/graphql";
import { cachedGraphQLRequest } from "@/lib/cached-graphql";
import type { ProductsResponse } from "@/components/catalog/type";
import { NextImage } from "@/components/common/NextImage";
import { Price } from "@/components/theme/ui/Price";
import { baseUrl, getImageUrl, NOT_IMAGE, CURRENCY_CODE } from "@/utils/constants";
import FeaturedTicker from "./FeaturedTicker";
import { cardPricing } from "@/utils/product-card";

/** Lista "Productos destacados" (los marcados como Destacado en el admin) para la columna izquierda. */
export default async function FeaturedProducts({ limit = 8, visible = 3 }: { limit?: number; visible?: number }) {
  // Solo los marcados como "Destacado" en el admin. Si la API falla, el bloque no se muestra (no rompe la página).
  let data: ProductsResponse | null = null;
  try {
    data = await cachedGraphQLRequest<ProductsResponse>("search", GET_FILTER_PRODUCTS, {
      filter: JSON.stringify({ featured: "1" }),
      first: 12,
      sortKey: "name",
      reverse: false,
    });
  } catch {
    return null;
  }
  const items = (data?.products?.edges ?? [])
    .map((e) => e.node as typeof e.node & { featured?: string })
    .filter((p) => p.featured === "1" || p.featured === "true")
    .slice(0, limit);
  if (!items.length) return null;

  return (
    <section className="overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
      <h2 className="flex items-center gap-2 bg-brand-dark px-4 py-3 text-sm font-bold uppercase tracking-wide text-white">
        <Flame size={16} className="text-tertiary" aria-hidden /> Productos destacados
      </h2>
      <FeaturedTicker visible={visible}>
        {items.map((p) => {
          const pricing = cardPricing(p);
          const shown = pricing.specialPrice ?? pricing.price;
          return (
            <li key={p.id} className="h-[80px]">
              <Link href={`/product/${p.urlKey || p.sku}`} className="flex h-full items-center gap-3 px-3 transition hover:bg-brand-soft">
                <div className="size-16 shrink-0 overflow-hidden rounded-md bg-surface-cool">
                  <NextImage
                    alt={p.name || ""}
                    src={getImageUrl(p.baseImageUrl, baseUrl, NOT_IMAGE) || ""}
                    width={64}
                    height={64}
                    sizes="64px"
                    className="size-16 object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm font-semibold leading-snug text-neutral-800 dark:text-white">{p.name}</p>
                  <Price amount={shown} className="text-sm font-extrabold text-brand" currencyCode={CURRENCY_CODE} />
                </div>
              </Link>
            </li>
          );
        })}
      </FeaturedTicker>
    </section>
  );
}

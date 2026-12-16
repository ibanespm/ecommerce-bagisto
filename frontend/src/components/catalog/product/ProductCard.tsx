import Link from "next/link";
import { FC } from "react";
import Grid from "@/components/theme/ui/grid/Grid";
import ProductCardActions from "@/components/catalog/product/ProductCardActions";
import { WishlistToggle } from "@/components/catalog/product/WishlistToggle";
import { CompareToggle } from "@/components/catalog/product/CompareToggle";
import { NextImage } from "@/components/common/NextImage";
import { Price } from "@/components/theme/ui/Price";
import WhatsAppButton from "@/components/common/WhatsAppButton";
import { Flame, Star } from "lucide-react";
import { getCardSettings } from "@/lib/card-settings";
import type { CardExtras } from "@/utils/product-card";

type ProductCardProps = {
  currency: string;
  price: string;
  specialPrice?: string;
  imageUrl: string;
  product: {
    urlKey: string;
    name: string;
    id: string;
    type: string;
    isSaleable?: string;
  };
  sizes?: string;
  priority?: boolean;
  backUrl?: string;
  extras?: CardExtras;
};

export const ProductCard = async ({
  currency,
  price,
  specialPrice,
  imageUrl,
  product,
  sizes = "(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw",
  priority = false,
  backUrl,
  extras,
}: ProductCardProps) => {
  const cfg = await getCardSettings();
  const onSale = Boolean(specialPrice && specialPrice != price && Number(price) > 0);
  const percent = onSale ? Math.round((1 - Number(specialPrice) / Number(price)) * 100) : 0;
  const saving = onSale ? Number(price) - Number(specialPrice) : 0;
  const colors = extras?.colors ?? [];
  const models = extras?.models ?? [];
  return (
    <Grid.Item
      key={product.id}
      className="animate-fadeIn flex flex-col gap-y-3 rounded-lg border border-neutral-100 bg-white p-2.5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-xl hover:shadow-brand/10 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="group relative overflow-hidden rounded-lg">
        <Link
          href={backUrl ? `/product/${product.urlKey}?backUrl=${encodeURIComponent(backUrl)}` : `/product/${product.urlKey}`}
          aria-label={`Ver ${product.name}`}
        >
          <div className="aspect-[353/283] h-auto truncate rounded-lg bg-surface-cool">
            <NextImage
              alt={product?.name || "Imagen del producto"}
              src={imageUrl}
              width={353}
              height={283}
              sizes={sizes}
              className={`rounded-lg bg-surface-cool object-contain transition duration-300 ease-in-out group-hover:scale-105`}
              priority={priority}
            />
          </div>
        </Link>


        <div className="absolute left-2 top-2 z-10 flex flex-col items-start gap-1">
          {cfg.bestseller && extras?.featured && (
            <span className="inline-flex items-center gap-1 rounded-md bg-tertiary px-2 py-1 text-[11px] font-bold text-white shadow">
              <Flame size={12} aria-hidden /> Más vendido
            </span>
          )}
          {cfg.percent && onSale && (
            <span className="rounded-md bg-sale px-2 py-1 text-[11px] font-bold text-white shadow">-{percent}%</span>
          )}
          {cfg.isnew && extras?.isNew && !extras?.featured && (
            <span className="rounded-md bg-brand px-2 py-1 text-[11px] font-bold text-white shadow">Nuevo</span>
          )}
        </div>

        <div className="absolute top-2 right-2 z-10 flex flex-col gap-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <WishlistToggle productId={product.id} />
          <CompareToggle productId={product.id} />
        </div>


        <div
          className="absolute bottom-[10px] lg:bottom-[16px] left-1/2 -translate-x-1/2 z-10 opacity-100 lg:opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        >
          <ProductCardActions productType={product.type} productId={product.id} productUrlKey={product.urlKey} isSaleable={product?.isSaleable} backUrl={backUrl} />
        </div>
      </div>

      <div className="px-1 pb-1">
        <h3 className="mb-2 line-clamp-2 min-h-10 text-sm font-semibold leading-snug text-neutral-800 dark:text-white md:text-base md:min-h-12">
          {product?.name}
        </h3>

        {cfg.stars && (extras?.reviewCount ?? 0) > 0 && (
          <div className="mb-1.5 flex items-center gap-1" aria-label={`Calificación ${extras!.rating.toFixed(1)} de 5`}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Star key={i} size={14} aria-hidden className={i <= Math.round(extras!.rating) ? "fill-amber-400 text-amber-400" : "text-neutral-300"} />
            ))}
            <span className="text-xs text-neutral-500">({extras!.reviewCount})</span>
          </div>
        )}

        {cfg.colors && colors.length > 0 && (
          <div className="mb-1.5 flex items-center gap-1.5">
            {colors.slice(0, 5).map((c, i) => (
              <span
                key={i}
                title={c.label}
                className="size-4 rounded-full border border-neutral-300"
                style={{ background: c.value ?? "#d4d4d8" }}
              />
            ))}
            {colors.length > 5 && <span className="text-xs text-neutral-500">+{colors.length - 5}</span>}
          </div>
        )}

        {cfg.models && models.length > 0 && (
          <div className="mb-1.5 flex flex-wrap gap-1">
            {models.slice(0, 3).map((m, i) => (
              <span key={i} className="rounded border border-neutral-200 px-1.5 py-0.5 text-[11px] text-neutral-600 dark:border-neutral-700 dark:text-neutral-300">{m}</span>
            ))}
            {models.length > 3 && <span className="text-[11px] text-neutral-500">+{models.length - 3}</span>}
          </div>
        )}

        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            {(product?.type === "configurable" || product?.type === "grouped") && !onSale && (
              <span className="block text-xs text-gray-600 dark:text-gray-400">
                {product?.type === "configurable" ? "Desde" : "A partir de"}
              </span>
            )}
            {onSale ? (
              <div className="flex flex-wrap items-baseline gap-x-2">
                <Price amount={specialPrice} className="text-base font-extrabold text-brand md:text-lg" currencyCode={currency} />
                {cfg.strike && (
                  <Price
                    amount={price}
                    className="text-xs font-medium text-neutral-500 md:text-sm"
                    style={{ textDecoration: "line-through", textDecorationColor: "#8a8787", textDecorationThickness: "2px" }}
                    currencyCode={currency}
                  />
                )}
              </div>
            ) : (
              <Price amount={price} className="text-base font-extrabold text-brand md:text-lg" currencyCode={currency} />
            )}
            {cfg.saving && onSale && (
              <span className="block text-xs font-semibold text-sale">Ahorras {currency} {saving.toFixed(2)}</span>
            )}
          </div>
          {cfg.whatsapp && (
            <WhatsAppButton
              variant="icon"
              label="Consultar por WhatsApp"
              message={`Hola, me interesa: ${product.name} (${currency} ${onSale ? specialPrice : price}). ¿Está disponible?`}
              urlPath={`/product/${product.urlKey}`}
            />
          )}
        </div>
      </div>
    </Grid.Item>
  );
};

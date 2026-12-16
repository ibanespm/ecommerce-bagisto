import { CURRENCY_CODE } from "@/utils/constants";
import { ProductCard } from "@components/catalog/product/ProductCard";
import { ProductsSectionProps } from "@components/catalog/type";
import { baseUrl, getImageUrl, NOT_IMAGE } from "@utils/constants";
import { cardExtras, cardPricing } from "@utils/product-card";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const Theme = ({ title, description, products }: ProductsSectionProps) => {
  return (
    <section className="pt-6 sm:pt-12 lg:pt-20">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-brand-dark dark:text-white md:text-3xl">
            {title}
          </h2>
        </div>
        <Link href="/search" className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
          Ver todo <ArrowRight size={16} aria-hidden />
        </Link>
      </div>

      <div className="w-full pb-6 pt-1">
        <ul className="m-0 grid grid-cols-2 justify-center gap-5 lg:gap-6 p-0 xss:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {products.map((item, index) => {
            const imageUrl = getImageUrl(
              item?.baseImageUrl,
              baseUrl,
              NOT_IMAGE,
            );
            const pricing = cardPricing(item);

            return (
              <ProductCard
                key={item.id ?? index}
                currency={CURRENCY_CODE}
                imageUrl={imageUrl || ""}
                price={pricing.price}
                extras={cardExtras(item)}
                product={{
                  urlKey: item.urlKey || item.sku,
                  name: item?.name || item.sku,
                  id: item.id,
                  type: item.type,
                  isSaleable: item.isSaleable,
                }}
                specialPrice={pricing.specialPrice}
                priority={index < 4}
              />
            );
          })}
        </ul>
      </div>
    </section>
  );
};

export default Theme;

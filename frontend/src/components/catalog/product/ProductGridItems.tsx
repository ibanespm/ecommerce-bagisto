import { CURRENCY_CODE } from "@/utils/constants";
import { baseUrl, getImageUrl, NOT_IMAGE } from "@/utils/constants";
import { cardExtras, cardPricing } from "@/utils/product-card";
import { ProductCard } from "./ProductCard";
import { ProductNode } from "../type";

export default function ProductGridItems({
  products,
  backUrl,
}: {
  products: ProductNode[];
  backUrl?: string;
}) {
  return products.map((product, index) => {
    const imageUrl = getImageUrl(product?.baseImageUrl, baseUrl, NOT_IMAGE);
    const pricing = cardPricing(product);
    const currency = product?.priceHtml?.currencyCode ?? CURRENCY_CODE;
    return (
      <ProductCard
        key={product?.id ?? index}
        currency={currency}
        imageUrl={imageUrl || ""}
        price={pricing.price}
        specialPrice={pricing.specialPrice}
        extras={cardExtras(product)}
        product={{
          urlKey: product.urlKey || product.sku,
          name: product?.name || product.sku,
          id: product.id,
          type: product.type,
          isSaleable: product?.isSaleable,
        }}
        priority={index < 4}
        backUrl={backUrl}
      />
    );
  });
}

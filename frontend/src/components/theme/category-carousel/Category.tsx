import { CURRENCY_CODE } from "@/utils/constants";
import { NOT_IMAGE } from "@/utils/constants";
import Link from "next/link";
import { FC } from "react";
import { GridTileImage } from "../ui/grid/Tile";
import { BagistoCollectionMenus } from "@/types/types";

const Category: FC<{
  name: string;
  categories: BagistoCollectionMenus[];
}> = ({ name, categories }) => {
  return (
    <section>
      <div className="md:max-w-4.5xl mx-auto mb-10 w-auto px-0 text-center md:px-36">
        <h2 className="mb-2 text-28 font-semibold text-black dark:text-white xss:mb-4 xss:text-4xl">
          {name}
        </h2>
        <p className="font-normal text-black/60 dark:text-selected-white text-lg">
          ¡Descubre las últimas tendencias! Productos recién llegados: compra nuevos estilos, tecnología y básicos antes de que se agoten.
        </p>
      </div>
      <div className="w-full overflow-x-auto overflow-y-hidden">
        <ul className="m-0 grid grid-cols-1 gap-7 p-0 xss:grid-cols-2 sm:grid-cols-3">
          {categories.slice(0, 3).map((product) => (
            <li
              key={`${product?.id}`}
              className="relative aspect-[498/665] h-full w-full max-w-[498px] flex-none overflow-hidden rounded-[18px]"
            >
              <Link
                aria-label={`${product?.name}`}
                className="relative h-full w-full"
                href={`/search/${product.slug}`}
              >
                <GridTileImage
                  fill
                  alt={`${product?.name} ${product.id} - imagen del producto`}
                  className={
                    "relative rounded-[18px] overflow-hidden object-cover transition duration-300 ease-in-out group-hover:scale-105"
                  }
                  label={{
                    title: product?.name || "",
                    page: "category",
                    amount: "0",
                    currencyCode: CURRENCY_CODE,
                  }}
                  src={product?.logoUrl || NOT_IMAGE}
                />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default Category;

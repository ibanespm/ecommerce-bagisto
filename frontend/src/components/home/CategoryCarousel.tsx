import { FC } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { cachedGraphQLRequest } from "@/lib/cached-graphql";
import { GET_TREE_CATEGORIES } from "@/graphql";
import { CategoryNode, TreeCategoriesResponse } from "@/types/theme/category-tree";
import { getCategoryIcon } from "@components/common/icons/categoryIcons";

interface CategoryCarouselProps {
  options: {
    filters: Record<string, string | number | boolean | undefined>;
  };
}

type Cat = { id: string; name: string; slug: string; image: string | null };

/**
 * Tarjetas de categoría con foto. La imagen se sube en el admin:
 * Catálogo > Categorías > (editar) > Logo.
 */
const CategoryCarousel: FC<CategoryCarouselProps> = async () => {
  let categories: Cat[] = [];

  try {
    const data = await cachedGraphQLRequest<TreeCategoriesResponse>(
      "category",
      GET_TREE_CATEGORIES,
      { parentId: 1 },
    );
    categories = (data?.treeCategories || [])
      .filter((c: CategoryNode) => c.id !== "1")
      .map((c: CategoryNode) => ({
        id: c.id,
        name: c.translation?.name || "",
        slug: c.translation?.slug || "",
        image: c.logoUrl || null,
      }))
      .filter((c) => c.name && c.slug)
      .slice(0, 6);
  } catch (error) {
    console.error("Error fetching categories:", error);
    return null;
  }

  if (!categories.length) return null;

  return (
    <section className="pt-8 sm:pt-12 lg:pt-14">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-widest text-brand">Explora</p>
          <h2 className="text-2xl font-extrabold text-brand-dark dark:text-white md:text-3xl">
            Compra por categoría
          </h2>
        </div>
        <Link href="/search" className="hidden items-center gap-1 text-sm font-semibold text-brand hover:underline sm:inline-flex">
          Ver todo <ArrowRight size={16} aria-hidden />
        </Link>
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
        {categories.map((category) => {
          const Icon = getCategoryIcon(category.slug);
          return (
            <li key={category.id}>
              <Link
                href={`/search/${category.slug}`}
                aria-label={`Comprar en la categoría ${category.name}`}
                className="group relative block aspect-[4/5] overflow-hidden rounded-lg bg-surface-cool shadow-sm ring-1 ring-neutral-200 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:ring-brand/40 dark:ring-neutral-700"
              >
                {category.image ? (
                  <Image
                    src={category.image}
                    alt={category.name}
                    fill
                    sizes="(min-width:1024px) 16vw, (min-width:768px) 33vw, 50vw"
                    className="object-cover transition duration-500 group-hover:scale-110"
                  />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center bg-brand-soft text-brand">
                    <Icon size={48} aria-hidden />
                  </span>
                )}
                {/* degradado para que el texto siempre se lea */}
                <span className="absolute inset-0 bg-gradient-to-t from-brand-dark/90 via-brand-dark/10 to-transparent" />
                <span className="absolute left-3 top-3 flex size-9 items-center justify-center rounded-md bg-white/90 text-brand shadow">
                  <Icon size={18} aria-hidden />
                </span>
                <span className="absolute inset-x-0 bottom-0 p-3.5 text-white">
                  <span className="block text-base font-extrabold leading-tight">{category.name}</span>
                  <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brand-cyan transition-all group-hover:gap-2">
                    Ver productos <ArrowRight size={12} aria-hidden />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default CategoryCarousel;

import { GET_TREE_CATEGORIES } from "@/graphql";
import { cachedGraphQLRequest, getFilterAttributes } from "@/lib/cached-graphql";
import type { TreeCategoriesResponse } from "@/types/theme/category-tree";
import FilterSidebar from "./FilterSidebar";
import FeaturedProducts from "./FeaturedProducts";

/** Filtros de la portada: al aplicarlos llevan a /search con el filtro ya puesto. */
export default async function HomeFilters() {
  let tree: TreeCategoriesResponse | null = null;
  let filterAttributes: Awaited<ReturnType<typeof getFilterAttributes>> = [];
  try {
    [tree, filterAttributes] = await Promise.all([
      cachedGraphQLRequest<TreeCategoriesResponse>("category", GET_TREE_CATEGORIES, { parentId: 1 }),
      getFilterAttributes(),
    ]);
  } catch {
    return null;
  }
  const categories = (tree?.treeCategories ?? [])
    .filter((c) => c.id !== "1" && c.translation?.name && c.translation?.slug)
    .map((c) => ({ id: c.id, name: c.translation.name, slug: c.translation.slug }));

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
      <FilterSidebar filterAttributes={filterAttributes} categories={categories} />
    </div>
  );
}

export { FeaturedProducts };

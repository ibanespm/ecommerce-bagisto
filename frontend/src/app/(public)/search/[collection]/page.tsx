import { Metadata } from "next";
import { notFound } from "next/navigation";
import { isArray } from "@/utils/type-guards";
import Grid from "@components/theme/ui/grid/Grid";
import FilterShell from "@components/theme/filters/FilterShell";
import SortOrder from "@components/theme/filters/SortOrder";
import MobileFilter from "@components/theme/filters/MobileFilter";
import ProductGridItems from "@components/catalog/product/ProductGridItems";
import Pagination from "@components/catalog/Pagination";
import {
  ProductsResponse,
} from "@components/catalog/type";
import {
  GET_FILTER_PRODUCTS,
  GET_TREE_CATEGORIES,
} from "@/graphql";
import { cachedGraphQLRequest, cachedCategoryRequest, getFilterAttributes } from "@/lib/cached-graphql";
import { SortByFields } from "@utils/constants";
import SearchNoResult from "@/components/theme/search/SearchNoResult";
import { CategoryDetail } from "@components/theme/search/CategoryDetail";
import { Suspense } from "react";
import FilterListSkeleton from "@components/common/skeleton/FilterSkeleton";
import { TreeCategoriesResponse } from "@/types/theme/category-tree";
import { MobileSearchBar } from "@components/layout/navbar/MobileSearch";
import CategoryHeaderClient from "@components/layout/navbar/CategoryHeaderClient";
import { extractNumericId, findCategoryBySlug, buildProductFilters } from "@utils/helper";


export const dynamicParams = true;


export async function generateMetadata({
  params,
}: {
  params: Promise<{ collection: string }>;
}): Promise<Metadata> {
  const { collection: categorySlug } = await params;

  const treeData = await cachedGraphQLRequest<TreeCategoriesResponse>(
    "category",
    GET_TREE_CATEGORIES,
    { parentId: 1 }
  );

  const categories = treeData?.treeCategories || [];
  const categoryItem = findCategoryBySlug(categories, categorySlug);

  if (!categoryItem) return notFound();

  const translation = categoryItem.translation;

  return {
    title: translation?.metaTitle || translation?.name,
    description: translation?.description || `${translation?.name} - productos`,
  };
}

export default async function CategoryPage({
  searchParams,
  params,
}: {
  params: Promise<{ collection: string }>;
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { collection: categorySlug } = await params;
  const resolvedParams = await searchParams;

  const [treeData, filterAttributes] = await Promise.all([
    cachedGraphQLRequest<TreeCategoriesResponse>(
      "category",
      GET_TREE_CATEGORIES,
      { parentId: 1 }
    ),
    getFilterAttributes(),
  ]);

  const categories = treeData?.treeCategories || [];
  const categoryItem = findCategoryBySlug(categories, categorySlug);

  if (!categoryItem) return notFound();

  const numericId = extractNumericId(categoryItem.id);

  const {
    q: searchValue,
    page,
    cursor,
    before,
  } = (resolvedParams || {}) as {
    [key: string]: string;
  };

  const itemsPerPage = 12;
  const currentPage = page ? parseInt(page) - 1 : 0;
  const sortValue = resolvedParams?.sort || "name-asc";
  const selectedSort =
    SortByFields.find((s) => s.key === sortValue) || SortByFields[0];

  const { filterObject: baseFilterObject } = buildProductFilters(resolvedParams || {});

  const filterObject: Record<string, string> = {
    ...baseFilterObject,
  };

  if (numericId) {
    filterObject.category_id = numericId;
  }

  const filterInput = JSON.stringify(filterObject);

  const [data] = await Promise.all([
    cachedCategoryRequest<ProductsResponse>(
      categorySlug,
      GET_FILTER_PRODUCTS,
      {
        query: searchValue || "",
        filter: filterInput,
        ...(before
          ? { last: itemsPerPage, before: before }
          : { first: itemsPerPage, after: cursor }),
        sortKey: selectedSort.sortKey,
        reverse: selectedSort.reverse,
      }
    ),
  ]);

  const products = data?.products?.edges?.map((e) => e.node) || [];
  const pageInfo = data?.products?.pageInfo;
  const totalCount = data?.products?.totalCount;
  const translation = categoryItem.translation;

  return (
    <>
      <CategoryHeaderClient />
      <MobileSearchBar />
      <section>
        <Suspense fallback={<FilterListSkeleton />}>
          <CategoryDetail
            categoryItem={{ description: translation?.description ?? "", name: translation?.name ?? "" }}

          />
        </Suspense>

        <FilterShell
          title={translation?.name ?? "Productos"}
          totalCount={totalCount}
          filterAttributes={filterAttributes}
          categories={categories
            .filter((c) => c.id !== "1" && c.translation?.name && c.translation?.slug)
            .map((c) => ({ id: c.id, name: c.translation.name, slug: c.translation.slug }))}
          activeSlug={categorySlug}
        >

        {isArray(products) && products.length > 0 ? (
          <Grid
            className="grid grid-flow-row grid-cols-2 gap-4 md:grid-cols-3 lg:gap-5 xl:grid-cols-3 2xl:grid-cols-4"
          >
            <ProductGridItems products={products} backUrl={`/search/${categorySlug}`} />
          </Grid>
        ) : (
          <SearchNoResult />
        )}

        {isArray(products) && (totalCount > itemsPerPage || pageInfo?.hasNextPage) && (
          <nav
            aria-label="Paginación de la colección"
            className="my-10 block items-center sm:flex"
          >
            <Pagination
              itemsPerPage={itemsPerPage}
              itemsTotal={totalCount || 0}
              currentPage={currentPage}
              nextCursor={pageInfo?.endCursor}
              prevCursor={pageInfo?.startCursor}
            />
          </nav>
        )}
        </FilterShell>
      </section>
    </>
  );
}

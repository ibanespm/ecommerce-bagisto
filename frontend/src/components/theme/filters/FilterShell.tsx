import { ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import FilterSidebar, { SidebarCategory } from "./FilterSidebar";
import ActiveFilterBar from "./ActiveFilterBar";
import FeaturedProducts from "./FeaturedProducts";
import SortOrder from "./SortOrder";
import { SortByFields } from "@/utils/constants";
import type { FilterAttribute } from "@/components/catalog/type";

/**
 * Estructura estilo Udemy: filtros a la izquierda (colapsables), resultados a la derecha.
 * En móvil los filtros van en un desplegable sobre los resultados.
 */
export default function FilterShell({
  title,
  totalCount,
  filterAttributes,
  categories,
  activeSlug,
  children,
}: {
  title: string;
  totalCount?: number;
  filterAttributes: FilterAttribute[];
  categories: SidebarCategory[];
  activeSlug?: string;
  children: ReactNode;
}) {
  const sidebar = (
    <FilterSidebar filterAttributes={filterAttributes} categories={categories} activeSlug={activeSlug} />
  );

  return (
    <div className="mx-auto w-full max-w-screen-2xl px-4 py-6 xss:px-6 lg:py-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-dark dark:text-white md:text-3xl">{title}</h1>
          {typeof totalCount === "number" && (
            <p className="mt-1 text-sm text-neutral-500">
              {totalCount} {totalCount === 1 ? "resultado" : "resultados"}
            </p>
          )}
        </div>
        <SortOrder sortOrders={SortByFields} title="Ordenar por" />
      </div>

      <details className="group mb-5 rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-700 dark:bg-neutral-900 lg:hidden">
        <summary className="flex cursor-pointer list-none items-center gap-2 text-base font-bold text-brand-dark dark:text-white">
          <SlidersHorizontal size={18} className="text-brand" aria-hidden /> Filtros
        </summary>
        <div className="mt-3">{sidebar}</div>
      </details>

      <div className="lg:grid lg:grid-cols-[270px_minmax(0,1fr)] lg:items-start lg:gap-8">
        <aside
          className="hidden space-y-5 lg:block"
          style={{ position: "sticky", top: 190, maxHeight: "calc(100vh - 205px)", overflowY: "auto" }}
        >
          <div className="rounded-lg border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
            {sidebar}
          </div>
          <FeaturedProducts />
        </aside>
        <div className="min-w-0">
          <ActiveFilterBar filterAttributes={filterAttributes} />
          {children}
        </div>
      </div>
    </div>
  );
}

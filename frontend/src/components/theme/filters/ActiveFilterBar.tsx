"use client";

import { Loader2, SlidersHorizontal } from "lucide-react";
import type { FilterAttribute } from "@/components/catalog/type";
import { Chip, useFilters } from "./FilterSidebar";

/** Barra de filtros aplicados que va encima de los resultados. */
export default function ActiveFilterBar({ filterAttributes }: { filterAttributes: FilterAttribute[] }) {
  const { chips, clearAll, isPending } = useFilters(filterAttributes);
  if (!chips.length) return null;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-brand/15 bg-white p-3 shadow-sm dark:bg-neutral-900">
      <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-neutral-500">
        {isPending ? <Loader2 size={14} className="animate-spin text-brand" aria-hidden /> : <SlidersHorizontal size={14} aria-hidden />}
        Filtros aplicados
      </span>
      {chips.map((c) => (
        <Chip key={c.key} group={c.group} label={c.label} onRemove={c.remove} />
      ))}
      <button type="button" onClick={clearAll} className="ml-auto text-xs font-bold text-brand hover:underline">
        Limpiar todo
      </button>
    </div>
  );
}

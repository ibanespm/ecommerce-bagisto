"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown, Loader2, SlidersHorizontal, X } from "lucide-react";
import { createUrl } from "@/utils/helper";
import { PAGE, SORT, QUERY } from "@/utils/constants";
import type { FilterAttribute } from "@/components/catalog/type";
import { getCategoryIcon } from "@components/common/icons/categoryIcons";

export type SidebarCategory = { id: string; name: string; slug: string };

const PRICE_MIN = "price_min";
const PRICE_MAX = "price_max";
const PRICE_RANGES = [
  { label: "Hasta S/ 100", min: "", max: "100" },
  { label: "S/ 100 – S/ 300", min: "100", max: "300" },
  { label: "S/ 300 – S/ 600", min: "300", max: "600" },
  { label: "Más de S/ 600", min: "600", max: "" },
];

const numericId = (id: string) => id.split("/").pop() ?? id;
const attrTitle = (a: FilterAttribute) =>
  a.code === "brand" ? "Marca" : a.code === "color" ? "Color" : a.code === "size" ? "Talla" : a.adminName;

/** Lógica compartida por el panel lateral y la barra de filtros aplicados. */
export function useFilters(filterAttributes: FilterAttribute[]) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const go = (next: URLSearchParams) => {
    next.delete(PAGE);
    next.delete("cursor");
    next.delete("before");
    // Desde la portada los filtros llevan al listado.
    const target = pathname === "/" ? "/search" : pathname;
    startTransition(() => router.replace(createUrl(target, next), { scroll: false }));
  };

  const toggleOption = (code: string, optionId: string) => {
    const next = new URLSearchParams(params.toString());
    const current = new Set((next.get(code) ?? "").split(",").filter(Boolean));
    const id = numericId(optionId);
    if (current.has(id)) current.delete(id);
    else current.add(id);
    if (current.size) next.set(code, Array.from(current).join(","));
    else next.delete(code);
    go(next);
  };

  const setPrice = (min: string, max: string) => {
    const next = new URLSearchParams(params.toString());
    if (min) next.set(PRICE_MIN, min); else next.delete(PRICE_MIN);
    if (max) next.set(PRICE_MAX, max); else next.delete(PRICE_MAX);
    go(next);
  };

  const clearAll = () => {
    const next = new URLSearchParams();
    const sort = params.get(SORT);
    const q = params.get(QUERY);
    if (sort) next.set(SORT, sort);
    if (q) next.set(QUERY, q);
    go(next);
  };

  const priceMin = params.get(PRICE_MIN) ?? "";
  const priceMax = params.get(PRICE_MAX) ?? "";

  const chips = useMemo(() => {
    const list: { key: string; group: string; label: string; remove: () => void }[] = [];
    for (const attr of filterAttributes) {
      const selected = new Set((params.get(attr.code) ?? "").split(",").filter(Boolean));
      for (const opt of attr.options) {
        if (selected.has(numericId(opt.id))) {
          list.push({ key: `${attr.code}-${opt.id}`, group: attrTitle(attr), label: opt.adminName, remove: () => toggleOption(attr.code, opt.id) });
        }
      }
    }
    if (priceMin || priceMax) {
      const label = priceMin && priceMax ? `S/ ${priceMin} – S/ ${priceMax}` : priceMin ? `Desde S/ ${priceMin}` : `Hasta S/ ${priceMax}`;
      list.push({ key: "price", group: "Precio", label, remove: () => setPrice("", "") });
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, filterAttributes]);

  return { params, isPending, chips, toggleOption, setPrice, clearAll, priceMin, priceMax };
}

export function Chip({ group, label, onRemove }: { group: string; label: string; onRemove: () => void }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Quitar filtro ${group}: ${label}`}
      className="group inline-flex items-center gap-1.5 rounded-md border border-brand/30 bg-brand-soft py-1 pl-3 pr-1.5 text-xs font-semibold text-brand transition hover:border-brand hover:bg-brand hover:text-white"
    >
      <span className="opacity-60">{group}:</span> {label}
      <span className="flex size-4 items-center justify-center rounded bg-brand/15 group-hover:bg-white/25">
        <X size={10} aria-hidden />
      </span>
    </button>
  );
}

function Section({
  title,
  count = 0,
  children,
  defaultOpen = true,
}: {
  title: string;
  count?: number;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-neutral-200 py-4 last:border-b-0 dark:border-neutral-700">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 text-left text-base font-bold text-brand-dark dark:text-white"
      >
        <span className="flex items-center gap-2">
          {title}
          {count > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-brand text-[11px] font-bold text-white">{count}</span>
          )}
        </span>
        <ChevronDown size={18} className={`transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
}

function Option({ active, onClick, children, round = false }: { active: boolean; onClick: () => void; children: React.ReactNode; round?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition ${
        active ? "bg-brand-soft font-semibold text-brand" : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
      }`}
    >
      <span
        className={`flex size-5 shrink-0 items-center justify-center border-2 transition ${round ? "rounded-full" : "rounded-md"} ${
          active ? "border-brand bg-brand text-white" : "border-neutral-300 bg-white"
        }`}
      >
        {active && <Check size={12} strokeWidth={3} aria-hidden />}
      </span>
      {children}
    </button>
  );
}

export default function FilterSidebar({
  filterAttributes,
  categories,
  activeSlug,
}: {
  filterAttributes: FilterAttribute[];
  categories: SidebarCategory[];
  activeSlug?: string;
}) {
  const { params, isPending, chips, toggleOption, setPrice, clearAll, priceMin, priceMax } = useFilters(filterAttributes);
  const [minInput, setMinInput] = useState(priceMin);
  const [maxInput, setMaxInput] = useState(priceMax);
  const priceActive = Boolean(priceMin || priceMax);

  return (
    <div className={`${isPending ? "pointer-events-none opacity-60" : ""} transition-opacity`}>
      <div className="mb-1 flex items-center justify-between">
        <h2 className="inline-flex items-center gap-2 text-lg font-extrabold text-brand-dark dark:text-white">
          {isPending ? <Loader2 size={18} className="animate-spin text-brand" aria-hidden /> : <SlidersHorizontal size={18} className="text-brand" aria-hidden />}
          Filtros
        </h2>
        {chips.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clearAll();
              setMinInput("");
              setMaxInput("");
            }}
            className="rounded-md bg-sale-soft px-3 py-1 text-xs font-bold text-sale transition hover:bg-sale hover:text-white"
          >
            Limpiar ({chips.length})
          </button>
        )}
      </div>

      {categories.length > 0 && (
        <Section title="Categoría">
          <ul className="space-y-0.5">
            <li>
              <Link
                href="/search"
                className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition hover:bg-brand-soft ${!activeSlug ? "bg-brand-soft font-bold text-brand" : "text-neutral-700 dark:text-neutral-200"}`}
              >
                Todos los productos
              </Link>
            </li>
            {categories.map((c) => {
              const Icon = getCategoryIcon(c.slug);
              const active = c.slug === activeSlug;
              return (
                <li key={c.id}>
                  <Link
                    href={`/search/${c.slug}`}
                    className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition hover:bg-brand-soft ${active ? "bg-brand-soft font-bold text-brand" : "text-neutral-700 dark:text-neutral-200"}`}
                  >
                    <Icon size={15} className="text-brand" aria-hidden /> {c.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Section title="Precio" count={priceActive ? 1 : 0}>
        <div className="space-y-0.5">
          {PRICE_RANGES.map((r) => {
            const active = priceMin === r.min && priceMax === r.max;
            return (
              <Option key={r.label} round active={active} onClick={() => (active ? setPrice("", "") : setPrice(r.min, r.max))}>
                {r.label}
              </Option>
            );
          })}
        </div>
        <form
          className="mt-3 flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setPrice(minInput.trim(), maxInput.trim());
          }}
        >
          <input
            inputMode="numeric"
            value={minInput}
            onChange={(e) => setMinInput(e.target.value.replace(/\D/g, ""))}
            placeholder="S/ Mín"
            aria-label="Precio mínimo"
            className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 dark:bg-transparent"
          />
          <span className="text-neutral-400">–</span>
          <input
            inputMode="numeric"
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value.replace(/\D/g, ""))}
            placeholder="S/ Máx"
            aria-label="Precio máximo"
            className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 dark:bg-transparent"
          />
          <button type="submit" className="btn-brand rounded-lg px-3.5 py-2 text-sm font-bold" aria-label="Aplicar precio">
            Ir
          </button>
        </form>
      </Section>

      {filterAttributes
        .filter((a) => a.options.length > 0)
        .map((attr) => {
          const selected = new Set((params.get(attr.code) ?? "").split(",").filter(Boolean));
          return (
            <Section key={attr.id} title={attrTitle(attr)} count={selected.size}>
              <div className="max-h-72 space-y-0.5 overflow-y-auto pr-1">
                {attr.options.map((opt) => (
                  <Option key={opt.id} active={selected.has(numericId(opt.id))} onClick={() => toggleOption(attr.code, opt.id)}>
                    {opt.adminName}
                  </Option>
                ))}
              </div>
            </Section>
          );
        })}
    </div>
  );
}

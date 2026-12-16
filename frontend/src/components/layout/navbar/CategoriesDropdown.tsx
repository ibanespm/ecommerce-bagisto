"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu } from "lucide-react";
import { getCategoryIcon } from "@components/common/icons/categoryIcons";

type Item = { id: string; name: string; slug: string };

/** Botón "CATEGORÍAS" con panel desplegable (como la barra de la referencia). */
export default function CategoriesDropdown({ items }: { items: Item[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, []);

  return (
    <div ref={ref} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen(!open)}
        className="flex h-12 items-center gap-3 rounded-lg bg-brand-dark px-5 text-sm font-extrabold uppercase tracking-wide text-white transition hover:bg-black"
      >
        <Menu size={20} aria-hidden /> Categorías
        <ChevronDown size={16} className={`transition ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-[70] w-72 pt-2">
          <ul className="overflow-hidden rounded-lg border border-neutral-100 bg-white p-2 shadow-2xl dark:border-neutral-700 dark:bg-neutral-900">
            <li>
              <Link
                href="/search"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold text-brand transition hover:bg-brand-soft"
              >
                Ver todos los productos
              </Link>
            </li>
            {items.map((c) => {
              const Icon = getCategoryIcon(c.slug);
              return (
                <li key={c.id}>
                  <Link
                    href={`/search/${c.slug}`}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-brand-soft hover:text-brand dark:text-neutral-200"
                  >
                    <span className="flex size-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                      <Icon size={16} aria-hidden />
                    </span>
                    {c.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

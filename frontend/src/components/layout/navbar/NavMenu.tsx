import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { getHeaderMenu } from "@/lib/header-menu";

/** Menú principal (Empresa ▾, Productos, Contactos…) junto al logo. Se edita en Temas > "Menú principal y contacto". */
export default async function NavMenu() {
  const { menu, dropdownTitle, dropdownItems } = await getHeaderMenu();
  if (!menu.length && !dropdownItems.length) return null;

  const cls = "rounded-lg px-3 py-2 text-[15px] font-semibold text-neutral-700 transition hover:bg-brand-soft hover:text-brand dark:text-neutral-200";

  return (
    <nav aria-label="Menú principal" className="hidden items-center gap-1 lg:flex">
      {dropdownItems.length > 0 && (
        <div className="group relative">
          <button type="button" className={`${cls} inline-flex items-center gap-1`}>
            {dropdownTitle || "Empresa"}
            <ChevronDown size={15} className="transition group-hover:rotate-180" aria-hidden />
          </button>
          <ul className="invisible absolute left-0 top-full z-[60] min-w-52 rounded-lg border border-neutral-100 bg-white py-1.5 opacity-0 shadow-xl transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 dark:border-neutral-700 dark:bg-neutral-900">
            {dropdownItems.map((i, idx) => (
              <li key={`${i.title}-${idx}`}>
                <Link href={i.url} className="block px-4 py-2 text-sm font-medium hover:bg-brand-soft hover:text-brand dark:hover:bg-neutral-800">
                  {i.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      {menu.map((m, i) => (
        <Link key={`${m.title}-${i}`} href={m.url} className={cls}>
          {m.title}
        </Link>
      ))}
    </nav>
  );
}

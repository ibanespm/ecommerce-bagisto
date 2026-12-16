import Link from "next/link";
import { Suspense } from "react";
import Search from "./Search";
import { SearchSkeleton } from "@/components/common/skeleton/SearchSkeleton";
import LogoIcon from "@components/common/icons/LogoIcon";
import { CategoriesMenu } from "./CategoriesMenu";
import { CartAndUserActions } from "./CartAndUserActions";
import TopBar from "./TopBar";
import NavMenu from "./NavMenu";
import Cart from "@/components/cart";
import UserAccount from "@components/customer/credentials";
import ThemeSwitcherWrapper from "@components/theme/theme-switch";
import { SessionManager } from "@/providers";
import { NavigationSkeleton } from "./NavigationSkeleton";
import { ActionsSkeleton } from "./ActionsSkeleton";
import { IconSkeleton } from "@/components/common/skeleton/IconSkeleton";
import { NavbarErrorBoundary } from "@/components/error/ErrorBoundary";

export default function Navbar() {
  return (
    <NavbarErrorBoundary>
      <header className="sticky top-0 z-[50] main-nav shadow-[0_6px_18px_-10px_rgba(22,15,69,0.35)]">
        {/* 1) Contacto + redes */}
        <Suspense fallback={null}>
          <TopBar />
        </Suspense>

        {/* 2) Escritorio: logo + menú | tema y cuenta */}
        <div className="hidden border-b border-neutral-100 bg-white dark:border-neutral-800 dark:bg-neutral-900 lg:block">
          <div className="mx-auto flex w-full max-w-screen-2xl items-center justify-between gap-6 px-6 py-2">
            <div className="flex items-center gap-6">
              <Link className="flex h-12 shrink-0 items-center" href="/" aria-label="Ir a la página principal">
                <LogoIcon />
              </Link>
              <Suspense fallback={null}>
                <NavMenu />
              </Suspense>
            </div>
            <div className="flex items-center gap-3">
              <ThemeSwitcherWrapper />
              <Suspense fallback={<IconSkeleton />}>
                <SessionManager>
                  <UserAccount />
                </SessionManager>
              </Suspense>
            </div>
          </div>
        </div>

        {/* 3) Escritorio: barra de marca con categorías, buscador y carrito */}
        <div className="nav-promo-bar hidden bg-gradient-to-r from-[#3a2da6] via-brand to-[#7a5cff] lg:block">
          <div className="mx-auto flex w-full max-w-screen-2xl items-center gap-4 px-6 py-2.5">
            <Suspense fallback={<NavigationSkeleton />}>
              <CategoriesMenu type="desktop" />
            </Suspense>
            <div className="flex-1 [&>div]:max-w-none [&>div]:min-w-0 xl:[&>div]:min-w-0">
              <Suspense fallback={<SearchSkeleton />}>
                <Search search={false} />
              </Suspense>
            </div>
            <Cart />
          </div>
        </div>

        {/* Móvil / tablet */}
        <nav className="relative flex flex-col items-center justify-between gap-4 border-b border-neutral-100 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900 min-[769px]:flex-row lg:hidden">
          <div className="flex w-full items-center justify-between gap-0 sm:gap-4">
            <Link className="flex h-9 shrink-0 items-center" href="/" aria-label="Ir a la página principal">
              <LogoIcon />
            </Link>
            <div className="hidden flex-1 justify-center min-[769px]:flex">
              <Suspense fallback={<SearchSkeleton />}>
                <Search search={false} />
              </Suspense>
            </div>
            <Suspense fallback={<ActionsSkeleton />}>
              <CartAndUserActions />
            </Suspense>
          </div>
        </nav>
      </header>

      <Suspense fallback={null}>
        <CategoriesMenu type="mobile" />
      </Suspense>
    </NavbarErrorBoundary>
  );
}

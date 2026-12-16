import Link from "next/link";
import { Suspense } from "react";
import { isObject } from "@/utils/type-guards";
import { getThemeCustomization } from "@/utils/bagisto";
import LogoIcon from "@components/common/icons/LogoIcon";
import { SOCIALS, socialKey } from "@components/common/icons/social-icon/BrandIcons";
import { getHeaderMenu } from "@/lib/header-menu";
import Subscribe from "./Subscribe";
import FooterMenu from "./FooterMenu";
import ServiceContent from "./ServiceContent";
import { ThemeCustomizationTranslationEdge, FooterColumns, ThemeOptions } from "@/types/theme/theme-customization";
import { safeParse } from "@/utils/helper";
import { JSX } from "react";
const { COMPANY_NAME } = process.env;

async function getCopyrightDate() {

 
  const currentYear = new Date().getFullYear();
  return 2010 + (currentYear > 2010 ? `-${currentYear}` : "");
}

export default async function Footer() {

  const copyrightDate = await getCopyrightDate();
  const skeleton =
    "w-full h-6 animate-pulse rounded bg-neutral-200 dark:bg-neutral-700";
  const menu = await getThemeCustomization();
  const copyrightName = COMPANY_NAME || "";
  const services =
    menu?.services_content?.themeCustomizations?.edges?.[0]?.node;

  const footerLinksNode = menu?.footer_links?.themeCustomizations?.edges?.[0]?.node;
  const footerTranslation = (footerLinksNode?.translations?.edges?.find((e) => e?.node?.locale === "es") ?? footerLinksNode?.translations?.edges?.[0])?.node;
  const footerOptions: FooterColumns | null | undefined = typeof footerTranslation?.options === "string"
    ? safeParse(footerTranslation.options)
    : footerTranslation?.options;
  const { social: socialLinks } = await getHeaderMenu();


  return (
    <>
      {isObject(services) && services?.translations?.edges && (
        <ServiceContent
          name={services?.name}
          serviceData={[...(services?.translations?.edges ?? [])]
            .sort((a: ThemeCustomizationTranslationEdge, b: ThemeCustomizationTranslationEdge) => Number(b.node.locale === "es") - Number(a.node.locale === "es"))
            .map((edge: ThemeCustomizationTranslationEdge) => edge.node)}
        />
      )}
      <footer className="site-footer dark hidden border-t-4 border-brand bg-brand-dark text-sm text-white/80 lg:block">
        <div className="mx-auto flex w-full max-w-screen-2xl flex-col justify-between gap-6 gap-y-6 px-6 py-12 text-sm dark:border-neutral-700 min-[880px]:flex-row min-[880px]:gap-12 min-[880px]:gap-y-20 min-[880px]:px-4">
          <div className="flex flex-col gap-3.5">
            <Link
              className="flex items-center gap-2 md:pt-1 cursor-pointer"
              href="/"
              aria-label="Ir a la página principal"
              title="Ir a la página principal"
            >
              <span className="rounded-lg bg-white px-3 py-2"><LogoIcon /></span>
              <span className="sr-only">Ir a la página principal</span>
            </Link>
            <div className="flex gap-3.5">
              {socialLinks.map((item: ThemeOptions, index: number) => {
                const key = socialKey(item.title);
                if (!key) return null;
                const { Icon, bg, label } = SOCIALS[key];
                return (
                  <a
                    key={item.title ?? index}
                    href={item.url}
                    aria-label={`Sumaq Import Mayoristas en ${label}`}
                    title={label}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ background: bg }}
                    className="flex size-9 items-center justify-center rounded-full text-white transition hover:-translate-y-0.5 hover:scale-110"
                  >
                    <Icon size={18} />
                  </a>
                );
              })}
            </div>
          </div>
          <div className="flex flex-col gap-x-8 md:flex-row lg:gap-x-[50px]">
            <Suspense
              fallback={
                <div className="flex h-[188px] w-[200px] flex-col gap-2">
                  {Array(6)
                    .fill(0)
                    .map((_, index) => (
                      <div key={index} className={skeleton} />
                    ))}
                </div>
              }
            >
              <FooterMenu
                menu={menu?.footer_links?.themeCustomizations?.edges}
              />
            </Suspense>
            <Subscribe />
          </div>
        </div>
        <div className="border-t border-white/10 py-6 text-sm text-white/60">
          <div className="mx-auto flex w-full max-w-screen-2xl flex-col justify-center gap-1 px-4 md:flex-row">
            <p className="text-center">
              &copy; {copyrightDate} {copyrightName}
              {copyrightName.length && !copyrightName.endsWith(".")
                ? "."
                : ""}{" "}
              Todos los derechos reservados.
            </p>
            <hr className="mx-4 hidden h-4 w-px border-l border-neutral-400 md:inline-block" />
            <p className="text-center">Sumaq Import Mayoristas</p>
          </div>
        </div>
      </footer>
    </>
  );
}

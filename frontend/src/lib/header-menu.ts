import { getThemeCustomization } from "@/utils/bagisto";
import { safeParse } from "@/utils/helper";
import { socialKey } from "@components/common/icons/social-icon/BrandIcons";
import type { FooterColumns, ThemeOptions } from "@/types/theme/theme-customization";

/**
 * Lee el bloque "Menú principal y contacto" (Configuración > Temas) y lo separa:
 *  - Columna 1: enlaces del menú
 *  - Columna 2: submenú desplegable (la entrada con URL "#" es el título)
 *  - Columna 3: contacto (tel:, mailto:, wa.me, texto) y redes (Facebook, Instagram, TikTok, YouTube)
 */
const byOrder = (a: ThemeOptions, b: ThemeOptions) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0);
export const isPlaceholderUrl = (url?: string) => !url || url.trim() === "#";

export async function getHeaderMenu() {
  const data = await getThemeCustomization();
  const translations = data?.header_menu?.translations?.edges ?? [];
  const node = translations.find((e) => e?.node?.locale === "es")?.node ?? translations[0]?.node;
  const options = (typeof node?.options === "string"
    ? safeParse<FooterColumns>(node.options)
    : node?.options) as FooterColumns | null | undefined;

  const col3 = [...(options?.column_3 ?? [])].sort(byOrder);
  const sub = [...(options?.column_2 ?? [])].sort(byOrder);

  return {
    menu: [...(options?.column_1 ?? [])].sort(byOrder),
    dropdownTitle: sub.find((i) => isPlaceholderUrl(i.url))?.title as string | undefined,
    dropdownItems: sub.filter((i) => !isPlaceholderUrl(i.url)),
    contact: col3.filter((i) => !socialKey(i.title)),
    social: col3.filter((i) => socialKey(i.title)),
  };
}

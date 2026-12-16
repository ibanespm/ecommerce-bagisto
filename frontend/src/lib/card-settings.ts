import { getThemeCustomization } from "@/utils/bagisto";
import { safeParse } from "@/utils/helper";
import type { FooterColumns } from "@/types/theme/theme-customization";

/**
 * Qué muestra la tarjeta de producto. Se controla desde el admin:
 * Configuración > Temas > bloque "Tarjeta de producto" (tipo Enlaces del pie).
 * Cada entrada de la columna 1: Título = opción, URL = "si" o "no".
 */
export type CardSettings = {
  bestseller: boolean; // etiqueta "Más vendido" (productos marcados como destacados)
  isnew: boolean; // etiqueta "Nuevo"
  percent: boolean; // -20%
  saving: boolean; // "Ahorras S/ 20"
  strike: boolean; // precio anterior tachado
  stars: boolean; // reseñas con estrellas
  colors: boolean; // puntos de color
  models: boolean; // modelos / tallas / opciones
  whatsapp: boolean; // botón de WhatsApp
};

export const DEFAULT_CARD_SETTINGS: CardSettings = {
  bestseller: true, isnew: true, percent: true, saving: true, strike: true,
  stars: true, colors: true, models: true, whatsapp: true,
};

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const OFF = /^(no|0|false|off|ocultar|oculto)$/i;

function keyFor(title: string): keyof CardSettings | null {
  const t = norm(title);
  if (t.includes("vendido")) return "bestseller";
  if (t.includes("nuevo")) return "isnew";
  if (t.includes("porcentaje") || t.includes("%")) return "percent";
  if (t.includes("tachad")) return "strike";
  if (t.includes("descuento") || t.includes("ahorr")) return "saving";
  if (t.includes("estrella") || t.includes("resena") || t.includes("calific")) return "stars";
  if (t.includes("color")) return "colors";
  if (t.includes("modelo") || t.includes("talla") || t.includes("opcion")) return "models";
  if (t.includes("whatsapp")) return "whatsapp";
  return null;
}

export async function getCardSettings(): Promise<CardSettings> {
  const settings = { ...DEFAULT_CARD_SETTINGS };
  try {
    const data = await getThemeCustomization();
    const translations = data?.card_settings?.translations?.edges ?? [];
    const node = translations.find((e) => e?.node?.locale === "es")?.node ?? translations[0]?.node;
    const options = (typeof node?.options === "string"
      ? safeParse<FooterColumns>(node.options)
      : node?.options) as FooterColumns | null | undefined;
    for (const item of options?.column_1 ?? []) {
      const key = keyFor(String(item?.title ?? ""));
      if (key) settings[key] = !OFF.test(String(item?.url ?? "").trim());
    }
  } catch {
    /* usa los valores por defecto */
  }
  return settings;
}

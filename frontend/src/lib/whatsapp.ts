// Utilidades puras (sin imports de servidor) para armar enlaces de WhatsApp.
// El número sale del admin: Configuración > Temas > "Menú principal y contacto",
// entrada con URL https://wa.me/51XXXXXXXXX (columna 3).

type Translation = { node?: { locale?: string; options?: unknown } };

export function extractWhatsAppNumber(
  headerMenu: { translations?: { edges?: Translation[] } } | null | undefined,
): string | null {
  const edges = headerMenu?.translations?.edges ?? [];
  const node = edges.find((e) => e?.node?.locale === "es")?.node ?? edges[0]?.node;
  let options: { column_3?: { url?: string }[] } | null = null;
  try {
    options = typeof node?.options === "string" ? JSON.parse(node.options) : (node?.options as typeof options);
  } catch {
    options = null;
  }
  for (const item of options?.column_3 ?? []) {
    const m = /(?:wa\.me\/|phone=|api\.whatsapp\.com\/send\?phone=)\+?(\d{8,15})/i.exec(item?.url ?? "");
    if (m) return m[1];
  }
  return null;
}

export const whatsAppUrl = (number: string, text: string) =>
  `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

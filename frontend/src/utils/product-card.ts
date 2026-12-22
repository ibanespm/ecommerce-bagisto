import { safeParse } from "@/utils/helper";

type Reviewish = { totalCount?: number; edges?: { node?: { rating?: number | string; status?: string } }[] };
type CardSource = {
  type?: string;
  price?: unknown;
  minimumPrice?: string | number;
  regularMinimumPrice?: string | number;
  featured?: string | boolean | null;
  new?: string | boolean | null;
  superAttributeOptions?: string;
  reviews?: Reviewish;
};

export type CardExtras = {
  featured: boolean;
  isNew: boolean;
  rating: number;
  reviewCount: number;
  colors: { label: string; value?: string }[];
  models: string[];
};

const truthy = (v: unknown) => v === true || v === "1" || v === 1 || v === "true";
const num = (v: unknown) => {
  const x = v && typeof v === "object" ? (v as { value?: unknown }).value : v;
  const n = Number(x);
  return Number.isFinite(n) ? n : 0;
};

/** Precio regular y precio con descuento (si lo hay) para la tarjeta. */
export function cardPricing(item: CardSource) {
  const usesMin = ["configurable", "grouped", "bundle"].includes(item?.type ?? "");
  const current = num(item?.minimumPrice) || num(item?.price);
  const regular = num(item?.regularMinimumPrice) || (usesMin ? current : num(item?.price));
  if (regular > 0 && current > 0 && current < regular) {
    return { price: String(regular), specialPrice: String(current) };
  }
  return { price: String(usesMin ? current : regular || current), specialPrice: undefined };
}

/** Descuento en % (0 si no hay oferta). */
export function discountPercent({ price, specialPrice }: { price: string; specialPrice?: string }) {
  const regular = Number(price);
  return specialPrice && regular > 0 ? Math.round((1 - Number(specialPrice) / regular) * 100) : 0;
}

export function cardExtras(item: CardSource): CardExtras {
  // reviews es por producto (approvedReviews devuelve las de toda la tienda); se filtran las aprobadas.
  const edges = (item?.reviews?.edges ?? []).filter((e) => !e?.node?.status || e.node.status === "approved");
  const ratings = edges.map((e) => Number(e?.node?.rating)).filter((n) => n > 0);
  const reviewCount = ratings.length;
  const rating = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0;

  const attrs = safeParse<Array<{ code?: string; label?: string; options?: { label?: string; swatchValue?: string }[] }>>(
    item?.superAttributeOptions,
  );
  const list = Array.isArray(attrs) ? attrs : [];
  const colorAttr = list.find((a) => a?.code === "color");
  const colors = (colorAttr?.options ?? []).map((o) => ({
    label: o?.label ?? "",
    value: /^#|^rgb/i.test(o?.swatchValue ?? "") ? o?.swatchValue : undefined,
  }));
  const models = list
    .filter((a) => a?.code !== "color")
    .flatMap((a) => (a?.options ?? []).map((o) => o?.label ?? ""))
    .filter(Boolean);

  return { featured: truthy(item?.featured), isNew: truthy(item?.new), rating, reviewCount, colors, models };
}

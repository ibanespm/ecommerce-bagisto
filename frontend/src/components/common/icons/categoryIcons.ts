import { Boxes, Camera, Lightbulb, LayoutGrid, Mic, Plug, Smartphone, Sparkles, type LucideIcon } from "lucide-react";

/** Ícono por slug de categoría (las categorías nuevas usan Sparkles por defecto). */
const ICONS: Record<string, LucideIcon> = {
  "": LayoutGrid,
  tripodes: Camera,
  iluminacion: Lightbulb,
  microfonos: Mic,
  "estabilizadores-gimbal": Smartphone,
  "jaulas-para-camara": Boxes,
  adaptadores: Plug,
};

export const getCategoryIcon = (slug: string): LucideIcon => ICONS[slug] ?? Sparkles;

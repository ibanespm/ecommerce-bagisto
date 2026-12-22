import {
  BatteryCharging, Boxes, Camera, Gamepad2, Headphones, Lightbulb, LayoutGrid, Mic, Plug, Smartphone,
  Sparkles, Speaker, Tag, TabletSmartphone, Watch, Zap, type LucideIcon,
} from "lucide-react";

/** Ícono por slug de categoría (las categorías nuevas usan Sparkles por defecto). */
const ICONS: Record<string, LucideIcon> = {
  "": LayoutGrid,
  tripodes: Camera,
  iluminacion: Lightbulb,
  microfonos: Mic,
  "estabilizadores-gimbal": Smartphone,
  "jaulas-para-camara": Boxes,
  adaptadores: Plug,
  audio: Headphones,
  parlantes: Speaker,
  "carga-y-energia": Zap,
  "power-banks": BatteryCharging,
  soportes: TabletSmartphone,
  relojes: Watch,
  videojuegos: Gamepad2,
  ofertas: Tag,
};

export const getCategoryIcon = (slug: string): LucideIcon => ICONS[slug] ?? Sparkles;

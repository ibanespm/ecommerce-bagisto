"use client";

import { useEffect, useState } from "react";
import { getThemeCustomizationAction } from "@/utils/actions";
import { extractWhatsAppNumber, whatsAppUrl } from "@/lib/whatsapp";
import { WhatsAppGlyph } from "@components/common/icons/social-icon/BrandIcons";

// Se consulta una sola vez por sesión del navegador y se comparte entre todos los botones.
let cached: Promise<string | null> | null = null;
function loadNumber(): Promise<string | null> {
  cached ??= getThemeCustomizationAction()
    .then((res) => extractWhatsAppNumber((res as { header_menu?: never } | null)?.header_menu))
    .catch(() => null);
  return cached;
}

export function useWhatsAppNumber() {
  const [number, setNumber] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    loadNumber().then((n) => alive && setNumber(n));
    return () => {
      alive = false;
    };
  }, []);
  return number;
}

/**
 * Botón de WhatsApp. El dominio se agrega al hacer clic para que el enlace sea absoluto.
 * variant "icon": círculo chico para tarjetas; "full": botón ancho con texto.
 */
export default function WhatsAppButton({
  message,
  urlPath,
  variant = "full",
  label = "Pedir por WhatsApp",
  className = "",
}: {
  /** Texto del mensaje (serializable: se puede usar desde componentes de servidor). */
  message: string;
  /** Ruta de la página (p. ej. /product/xyz); se le antepone el dominio al hacer clic. */
  urlPath?: string;
  variant?: "icon" | "side" | "full";
  label?: string;
  className?: string;
}) {
  const number = useWhatsAppNumber();
  // Si el número aún no cargó (o no está configurado) el botón igual se muestra y abre WhatsApp para elegir contacto.
  const shown = number ? `+${number.slice(0, number.length - 9)} ${number.slice(-9).replace(/(\d{3})(?=\d)/g, "$1 ")}` : null;

  const open = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const link = urlPath ? `\n${window.location.origin}${urlPath}` : "";
    const text = message + link;
    const url = number ? whatsAppUrl(number, text) : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  if (variant === "side") {
    return (
      <button
        type="button"
        onClick={open}
        aria-label={label}
        title={shown ? `${label} · ${shown}` : label}
        className={`flex h-[55px] shrink-0 items-center justify-center gap-2 rounded-md bg-[#25D366] px-5 text-sm font-bold text-white transition hover:bg-[#1ebe5b] ${className}`}
      >
        <WhatsAppGlyph size={22} />
        <span className="hidden sm:inline">WhatsApp</span>
      </button>
    );
  }

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={open}
        aria-label={label}
        title={label}
        className={`flex size-9 items-center justify-center rounded-md bg-[#25D366] text-white shadow transition hover:scale-110 hover:bg-[#1ebe5b] ${className}`}
      >
        <WhatsAppGlyph size={20} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={open}
      className={`flex w-full items-center justify-center gap-2 rounded-md bg-[#25D366] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1ebe5b] ${className}`}
    >
      <WhatsAppGlyph size={20} />
      <span>{label}</span>
      {shown && <span className="rounded bg-white/20 px-2 py-0.5 text-xs font-semibold">{shown}</span>}
    </button>
  );
}

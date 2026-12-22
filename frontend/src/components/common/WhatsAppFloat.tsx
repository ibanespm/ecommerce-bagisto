"use client";

import { usePathname } from "next/navigation";
import { useWhatsAppNumber } from "./WhatsAppButton";
import { whatsAppUrl } from "@/lib/whatsapp";
import { WhatsAppGlyph } from "@components/common/icons/social-icon/BrandIcons";

/**
 * Botón flotante de WhatsApp (abajo a la derecha, en toda la tienda).
 * El número sale del admin: Configuración > Temas > "Menú principal y contacto", columna 3.
 */
export default function WhatsAppFloat() {
  const number = useWhatsAppNumber();
  const pathname = usePathname();

  const open = () => {
    const page = pathname === "/" ? "" : `\nEstoy viendo: ${window.location.origin}${pathname}`;
    // En la constancia y el checkout no se comparte la dirección de la página.
    const text = /^\/(pedido|checkout|account|pago|success)/.test(pathname)
      ? "Hola, necesito ayuda con mi pedido."
      : `Hola, quiero información sobre sus productos.${page}`;
    // Mientras carga el número (o si falta en el admin) WhatsApp deja elegir el contacto.
    const url = number ? whatsAppUrl(number, text) : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <button
      type="button"
      onClick={open}
      aria-label="Escríbenos por WhatsApp"
      title="Escríbenos por WhatsApp"
      className="fixed bottom-20 right-4 z-40 flex size-14 cursor-pointer items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105 hover:bg-[#1ebe5b] print:hidden lg:bottom-6 lg:right-6"
    >
      <WhatsAppGlyph size={30} />
    </button>
  );
}

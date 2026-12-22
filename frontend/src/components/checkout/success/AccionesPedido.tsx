"use client";

import { Printer } from "lucide-react";
import WhatsAppButton from "@/components/common/WhatsAppButton";

export default function AccionesPedido({ mensaje }: { mensaje: string }) {
  return (
    <>
      <WhatsAppButton message={mensaje} label="Coordinar por WhatsApp" className="sm:!w-auto" />
      <button
        type="button"
        onClick={() => window.print()}
        className="flex cursor-pointer items-center gap-2 rounded-md border border-neutral-300 px-5 py-3 text-sm font-bold transition hover:bg-neutral-100 dark:border-neutral-600 dark:hover:bg-neutral-800"
      >
        <Printer size={18} aria-hidden /> Imprimir o guardar PDF
      </button>
    </>
  );
}

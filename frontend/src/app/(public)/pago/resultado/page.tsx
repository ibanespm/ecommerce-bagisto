import type { Metadata } from "next";
import Link from "next/link";
import { ClearCartButton } from "@components/checkout/success/EmptyCart";

export const metadata: Metadata = {
  title: "Estado del pago",
  robots: { index: false, follow: false },
};

type Estado = "pendiente" | "rechazado" | "cancelado" | "revision" | "error";

const MENSAJES: Record<Estado, { titulo: string; texto: string }> = {
  pendiente: {
    titulo: "Tu pedido está registrado",
    texto:
      "El pago está pendiente de confirmación (por ejemplo, Yape o pago en efectivo). Te avisaremos por correo cuando Mercado Pago lo confirme.",
  },
  rechazado: {
    titulo: "El pago no fue aprobado",
    texto: "Mercado Pago rechazó el pago. Puedes intentarlo de nuevo con otro medio o tarjeta; tu carrito sigue guardado.",
  },
  cancelado: {
    titulo: "No se completó el pago",
    texto: "Volviste sin pagar. Tu carrito sigue guardado para cuando quieras finalizar la compra.",
  },
  revision: {
    titulo: "Estamos revisando tu pago",
    texto:
      "Recibimos la respuesta de Mercado Pago pero no pudimos registrar tu pedido automáticamente. Nos pondremos en contacto contigo; no vuelvas a pagar.",
  },
  error: {
    titulo: "No pudimos confirmar el pago",
    texto:
      "Hubo un problema al consultar tu pago. Si se debitó, lo registraremos en unos minutos; revisa tu correo antes de volver a intentarlo.",
  },
};

export default async function ResultadoPagoPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const estado = (typeof params.estado === "string" && params.estado in MENSAJES
    ? params.estado
    : "error") as Estado;
  const pedido = typeof params.pedido === "string" ? params.pedido.replace(/[^\w-]/g, "") : "";
  const { titulo, texto } = MENSAJES[estado];

  return (
    <div className="flex min-h-[calc(100vh-450px)] items-center px-4">
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 text-center font-outfit">
        <h1 className="text-3xl font-semibold sm:text-4xl">{titulo}</h1>
        {estado === "pendiente" && pedido && (
          <p className="text-lg">
            Número de pedido: <span className="font-semibold text-primary">#{pedido}</span>
          </p>
        )}
        <p className="text-lg text-black/60 dark:text-selected-white">{texto}</p>

        {estado === "pendiente" ? (
          // Limpia el carrito local: ya se convirtió en pedido.
          <ClearCartButton buttonName="Seguir comprando" redirect="/" />
        ) : estado === "rechazado" || estado === "cancelado" ? (
          <Link
            href="/checkout?step=payment"
            className="my-3 rounded-full bg-primary px-12 py-4 text-sm font-bold tracking-wide text-white"
          >
            Volver al pago
          </Link>
        ) : (
          <Link
            href="/"
            className="my-3 rounded-full bg-primary px-12 py-4 text-sm font-bold tracking-wide text-white"
          >
            Ir a la tienda
          </Link>
        )}
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getConstancia } from "@/lib/pedido";
import { ClearCartButton } from "@components/checkout/success/EmptyCart";
import AccionesPedido from "@components/checkout/success/AccionesPedido";
import LogoIcon from "@components/common/icons/LogoIcon";

export const metadata: Metadata = {
  title: "Constancia de pedido",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const soles = (monto: number) =>
  new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(monto);

function Dato({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-1 text-sm font-semibold text-black/60 dark:text-selected-white">{titulo}</h2>
      <div className="space-y-0.5 text-base">{children}</div>
    </div>
  );
}

async function Constancia({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const p = await getConstancia(ref);
  if (!p) notFound();

  const cancelado = p.estado === "canceled";
  const estado = cancelado ? "Cancelado" : p.pagado ? "Pagado" : "Pago pendiente";

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 font-outfit">
      {/* Al imprimir sale sólo la constancia. */}
      <style>{`@media print { nav, header, footer, .no-imprimir { display: none !important } @page { margin: 14mm } }`}</style>

      <div className="no-imprimir mb-8">
        <h1 className="text-2xl font-bold sm:text-3xl">
          {cancelado ? "Este pedido fue cancelado" : p.pagado ? "¡Gracias por tu compra!" : "Tu pedido está registrado"}
        </h1>
        {!cancelado && (
          <p className="mt-2 text-base text-black/60 dark:text-selected-white">
            {p.pagado
              ? "Recibimos tu pago. Te escribiremos para coordinar la entrega."
              : "Un asesor te escribirá para coordinar el pago y la entrega. También puedes escribirnos ahora."}
          </p>
        )}
      </div>

      <article className="rounded-lg border border-neutral-200 p-5 dark:border-neutral-700 sm:p-8 print:border-0 print:p-0">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b sm:flex-nowrap border-neutral-200 pb-5 dark:border-neutral-700">
          <div>
            <span className="inline-block rounded bg-white">
              <LogoIcon />
            </span>
            <p className="mt-2 text-sm text-black/60 dark:text-selected-white">
              {p.negocio.titular}
              {p.negocio.ruc && ` · RUC ${p.negocio.ruc}`}
              <br />
              {p.negocio.direccion}
              <br />
              {[p.negocio.telefono, p.negocio.correo].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div className="shrink-0 sm:text-right">
            <p className="text-lg font-bold">Pedido N.º {p.numero}</p>
            <p className="text-sm text-black/60 dark:text-selected-white">{p.fecha}</p>
            <p className={`mt-1 font-semibold ${cancelado ? "text-red-600" : p.pagado ? "text-green-700 dark:text-green-400" : "text-amber-700 dark:text-amber-400"}`}>
              {estado}
            </p>
          </div>
        </div>

        <div className="grid gap-6 py-6 sm:grid-cols-3">
          <Dato titulo="Cliente">
            <p>{p.cliente.nombre}</p>
            {p.cliente.documento && <p>DNI/RUC {p.cliente.documento}</p>}
            <p>{p.cliente.telefono}</p>
            {p.cliente.correo && <p className="break-all">{p.cliente.correo}</p>}
          </Dato>
          <Dato titulo="Entrega">
            <p>{p.entrega.metodo}</p>
            <p>{p.entrega.direccion}</p>
            {p.entrega.nombre !== p.cliente.nombre && <p>Recibe: {p.entrega.nombre}</p>}
          </Dato>
          <Dato titulo="Pago">
            <p>{p.pago.metodo}</p>
            {p.pago.operacion && <p>Operación N.º {p.pago.operacion}</p>}
          </Dato>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-base">
            <thead>
              <tr className="border-y border-neutral-200 text-sm dark:border-neutral-700">
                <th className="py-3 pr-3 font-semibold">Producto</th>
                <th className="px-3 py-3 text-center font-semibold">Cant.</th>
                <th className="px-3 py-3 text-right font-semibold">Precio</th>
                <th className="py-3 pl-3 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              {p.items.map((item, i) => (
                <tr key={`${item.sku}-${i}`} className="border-b border-neutral-200 align-top dark:border-neutral-700">
                  <td className="py-3 pr-3">
                    {item.nombre}
                    <span className="block text-sm text-black/60 dark:text-selected-white">{item.sku}</span>
                  </td>
                  <td className="px-3 py-3 text-center tabular-nums">{item.cantidad}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{soles(item.precio)}</td>
                  <td className="whitespace-nowrap py-3 pl-3 text-right tabular-nums">{soles(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="ml-auto mt-5 w-full max-w-xs space-y-2 tabular-nums">
          {[
            ["Subtotal", p.subtotal, true],
            ["Descuento", -p.descuento, p.descuento > 0],
            ["Impuestos", p.impuesto, p.impuesto > 0],
            ["Envío", p.envio, p.envio > 0],
          ]
            .filter(([, , visible]) => visible)
            .map(([rotulo, monto]) => (
              <div key={String(rotulo)} className="flex justify-between">
                <dt>{rotulo}</dt>
                <dd>{soles(Number(monto))}</dd>
              </div>
            ))}
          <div className="flex justify-between border-t border-neutral-200 pt-2 text-xl font-bold dark:border-neutral-700">
            <dt>Total</dt>
            <dd>{soles(p.total)}</dd>
          </div>
        </dl>

        {p.entrega.detalle && <p className="mt-6 text-sm">{p.entrega.detalle}</p>}
        <p className="mt-3 text-sm text-black/60 dark:text-selected-white">
          Esta constancia no reemplaza a la boleta o factura. Si la necesitas, solicítala a la tienda.
        </p>
      </article>

      <div className="no-imprimir mt-6 flex flex-wrap items-center gap-3">
        <AccionesPedido
          mensaje={`Hola, hice el pedido N.º ${p.numero} por ${soles(p.total)} a nombre de ${p.cliente.nombre}. Quiero coordinar ${p.pagado ? "la entrega" : "el pago y la entrega"}.`}
        />
        <ClearCartButton buttonName="Seguir comprando" redirect="/" />
      </div>
    </div>
  );
}

export default function PedidoPage(props: { params: Promise<{ ref: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <Constancia {...props} />
    </Suspense>
  );
}

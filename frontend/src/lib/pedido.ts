/** Constancia de pedido: la entrega el backend (paquete Sumaq/Tienda). Sólo para el servidor. */
export type Constancia = {
  numero: string;
  fecha: string;
  estado: string;
  pagado: boolean;
  moneda: string;
  cliente: { nombre: string; documento: string | null; telefono: string | null; correo: string | null };
  entrega: { metodo: string | null; detalle: string | null; nombre: string; direccion: string; telefono: string | null };
  pago: { metodo: string | null; operacion: string | null };
  items: { nombre: string; sku: string; cantidad: number; precio: number; total: number }[];
  subtotal: number;
  envio: number;
  impuesto: number;
  descuento: number;
  total: number;
  negocio: {
    nombre: string | null;
    titular: string | null;
    ruc: string | null;
    direccion: string;
    telefono: string | null;
    correo: string | null;
  };
};

const BACKEND = (process.env.NEXT_PUBLIC_BAGISTO_ENDPOINT || "").replace(/\/$/, "");

export const REFERENCIA = /^\d+-[a-f0-9]{32}$/;

async function pedir<T>(ruta: string, token?: string): Promise<T | null> {
  const res = await fetch(`${BACKEND}/api/tienda/${ruta}`, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "X-STOREFRONT-KEY": process.env.BAGISTO_STOREFRONT_KEY || "",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
  });
  return res.ok ? ((await res.json()) as T) : null;
}

export const getConstancia = (referencia: string) =>
  REFERENCIA.test(referencia) ? pedir<Constancia>(`pedido/${referencia}`) : Promise.resolve(null);

export const getReferencia = async (pedidoId: string, token: string) =>
  (await pedir<{ referencia: string }>(`referencia?pedido=${encodeURIComponent(pedidoId)}`, token))?.referencia ?? null;

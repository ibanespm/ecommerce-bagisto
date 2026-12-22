import { NextRequest, NextResponse } from "next/server";
import { getAuthToken } from "@/utils/helper";
import { getReferencia } from "@/lib/pedido";

/** POST {pedido}: devuelve la referencia de la constancia si el token del carrito es de quien compró. */
export async function POST(req: NextRequest) {
  const { pedido } = (await req.json().catch(() => ({}))) as { pedido?: string };
  const token = getAuthToken(req);

  if (!token || !/^\d+$/.test(String(pedido ?? ""))) {
    return NextResponse.json({ referencia: null }, { status: 400 });
  }

  try {
    return NextResponse.json({ referencia: await getReferencia(String(pedido), token) });
  } catch {
    return NextResponse.json({ referencia: null }, { status: 502 });
  }
}

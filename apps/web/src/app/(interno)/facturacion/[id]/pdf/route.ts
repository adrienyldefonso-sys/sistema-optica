import { archivoDeApi } from "@/lib/api";

export async function GET(_: Request, { params }: RouteContext<"/facturacion/[id]/pdf">) {
  const { id } = await params;
  return archivoDeApi(`/comprobantes/${encodeURIComponent(id)}/pdf`);
}

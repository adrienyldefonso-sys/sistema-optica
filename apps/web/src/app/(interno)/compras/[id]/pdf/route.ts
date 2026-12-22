import { archivoDeApi } from "@/lib/api";

export async function GET(_: Request, { params }: RouteContext<"/compras/[id]/pdf">) {
  const { id } = await params;
  return archivoDeApi(`/compras/${encodeURIComponent(id)}/pdf`);
}

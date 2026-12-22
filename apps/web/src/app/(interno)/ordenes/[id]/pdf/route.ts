import { archivoDeApi } from "@/lib/api";

export async function GET(_: Request, { params }: RouteContext<"/ordenes/[id]/pdf">) {
  const { id } = await params;
  return archivoDeApi(`/ordenes/${encodeURIComponent(id)}/pdf`);
}

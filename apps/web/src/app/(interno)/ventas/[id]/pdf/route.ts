import { archivoDeApi } from "@/lib/api";

export async function GET(_: Request, { params }: RouteContext<"/ventas/[id]/pdf">) {
  const { id } = await params;
  return archivoDeApi(`/ventas/${encodeURIComponent(id)}/pdf`);
}

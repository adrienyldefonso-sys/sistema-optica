import { archivoDeApi } from "@/lib/api";

export async function GET(_: Request, { params }: RouteContext<"/archivos/[id]">) {
  const { id } = await params;
  return archivoDeApi(`/archivos/${encodeURIComponent(id)}`);
}

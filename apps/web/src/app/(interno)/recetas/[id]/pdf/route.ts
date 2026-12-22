import { archivoDeApi } from "@/lib/api";

export async function GET(_: Request, { params }: RouteContext<"/recetas/[id]/pdf">) {
  const { id } = await params;
  return archivoDeApi(`/recetas/${encodeURIComponent(id)}/pdf`);
}

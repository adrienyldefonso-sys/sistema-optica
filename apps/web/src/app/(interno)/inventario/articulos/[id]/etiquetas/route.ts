import { archivoDeApi } from "@/lib/api";

export async function GET(
  peticion: Request,
  { params }: RouteContext<"/inventario/articulos/[id]/etiquetas">,
) {
  const { id } = await params;
  const { search } = new URL(peticion.url);
  return archivoDeApi(`/articulos/${encodeURIComponent(id)}/etiquetas${search}`);
}

import type { MetadataRoute } from "next";
import { SITIO } from "@/lib/sitio";
import { GUIAS } from "./(publica)/guias/guias";

export default function sitemap(): MetadataRoute.Sitemap {
  const guias = GUIAS.map((g) => `/guias/${g.slug}`);
  return ["", "/catalogo", "/guias", ...guias, "/citas", "/pedido", "/privacidad"].map((ruta) => ({
    url: `${SITIO}${ruta}`,
  }));
}

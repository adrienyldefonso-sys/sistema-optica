import type { MetadataRoute } from "next";
import { SITIO } from "@/lib/sitio";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/catalogo", "/reservar", "/pedido", "/privacidad"].map((ruta) => ({
    url: `${SITIO}${ruta}`,
  }));
}

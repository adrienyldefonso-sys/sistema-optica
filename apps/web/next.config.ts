import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La imagen de Docker lleva solo los archivos que el servidor usa.
  ...(process.env.NEXT_OUTPUT === "standalone" && {
    output: "standalone",
    outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  }),
  // La reserva en línea pasó a WhatsApp; la dirección quedó en mensajes ya enviados.
  redirects: () =>
    Promise.resolve([{ source: "/reservar", destination: "/citas", permanent: true }]),
  cacheComponents: true,
  partialPrefetching: true,
  // Los adjuntos del historial llegan por una acción: la API admite hasta 8 MB.
  experimental: {
    serverActions: { bodySizeLimit: "9mb" },
    // Las páginas internas esperan los datos de la sesión: el aviso de «navegación
    // instantánea» saldría en todas durante el desarrollo.
    instantInsights: { validationLevel: "manual-warning" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

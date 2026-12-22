import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La imagen de Docker lleva solo los archivos que el servidor usa.
  ...(process.env.NEXT_OUTPUT === "standalone" && {
    output: "standalone",
    outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  }),
  cacheComponents: true,
  partialPrefetching: true,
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

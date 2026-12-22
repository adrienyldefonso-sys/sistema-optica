/** Dirección pública de la web, sin barra final. */
export const SITIO = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

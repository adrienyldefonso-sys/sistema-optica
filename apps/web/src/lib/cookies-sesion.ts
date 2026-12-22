/** Cookies de la sesión, compartidas por proxy.ts y el código de servidor. */
export const COOKIE_ACCESO = "av_acceso";
export const COOKIE_REFRESCO = "av_refresco";

export const API_URL = process.env.API_URL ?? "http://localhost:4000";

export type Tokens = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
};

const base = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

/** Los navegadores no pueden leer los tokens desde JavaScript (httpOnly). */
export function cookiesDe({ accessToken, refreshToken, expiresIn }: Tokens) {
  return [
    // Se renueva un poco antes de que la API lo dé por vencido.
    { name: COOKIE_ACCESO, value: accessToken, maxAge: expiresIn - 30, ...base },
    { name: COOKIE_REFRESCO, value: refreshToken, maxAge: 12 * 60 * 60, ...base },
  ];
}

export function esRutaInterna(ruta: unknown): ruta is string {
  if (typeof ruta !== "string" || !ruta.startsWith("/")) return false;
  const origen = "http://interno.invalid";
  try {
    return new URL(ruta, origen).origin === origen;
  } catch {
    return false;
  }
}

import { NextResponse, type NextRequest } from "next/server";
import {
  API_URL,
  COOKIE_ACCESO,
  COOKIE_REFRESCO,
  cookiesDe,
  type Tokens,
} from "@/lib/cookies-sesion";

/** Todo lo demás pide sesión. */
const PUBLICAS = [
  "/login",
  "/",
  "/catalogo",
  "/citas",
  "/guias",
  "/pedido",
  "/privacidad",
  "/sistema.webmanifest",
  "/sitemap.xml",
  "/robots.txt",
  "/opengraph-image.jpg",
];

type Resultado = Tokens | "rechazado" | "sin-respuesta";

/**
 * Cada refresh token sirve una sola vez, y usarlo dos veces cierra la sesión
 * (la API lo toma por robado). Como el navegador hace varias peticiones a la
 * vez, todas las que traen el mismo token comparten una única renovación.
 */
const renovaciones = new Map<string, Promise<Resultado>>();

function renovar(refreshToken: string): Promise<Resultado> {
  const enCurso = renovaciones.get(refreshToken);
  if (enCurso) return enCurso;

  const renovacion = pedirTokens(refreshToken);
  renovaciones.set(refreshToken, renovacion);
  void renovacion.then((resultado) => {
    if (resultado === "sin-respuesta") renovaciones.delete(refreshToken);
    else setTimeout(() => renovaciones.delete(refreshToken), 60_000).unref();
  });
  return renovacion;
}

async function pedirTokens(refreshToken: string): Promise<Resultado> {
  try {
    const respuesta = await fetch(`${API_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    });
    if (respuesta.ok) return (await respuesta.json()) as Tokens;
    return respuesta.status === 401 ? "rechazado" : "sin-respuesta";
  } catch {
    return "sin-respuesta";
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;
  const publica = PUBLICAS.includes(pathname) || pathname.startsWith("/guias/");

  // La API rechazó la sesión: se empieza de cero.
  if (pathname === "/login" && searchParams.has("vencida")) {
    return sinSesion(NextResponse.next());
  }

  let tokens: Tokens | undefined;
  const refresco = request.cookies.get(COOKIE_REFRESCO)?.value;
  if (!request.cookies.has(COOKIE_ACCESO) && refresco) {
    const resultado = await renovar(refresco);
    if (resultado === "rechazado") {
      return publica ? sinSesion(NextResponse.next()) : aLogin();
    }
    if (resultado !== "sin-respuesta") {
      tokens = resultado;
      for (const { name, value } of cookiesDe(tokens)) {
        request.cookies.set(name, value);
      }
    }
  }

  // Las acciones de formulario (POST) comprueban la sesión por su cuenta.
  const navegacion = request.method === "GET";
  if (navegacion && !publica && !request.cookies.has(COOKIE_REFRESCO)) {
    return aLogin();
  }

  const respuesta =
    navegacion && pathname === "/login" && request.cookies.has(COOKIE_ACCESO)
      ? NextResponse.redirect(new URL("/inicio", request.url))
      : NextResponse.next({ request: { headers: request.headers } });
  if (tokens) {
    for (const cookie of cookiesDe(tokens)) respuesta.cookies.set(cookie);
  }
  return respuesta;

  function aLogin() {
    const destino = new URL("/login", request.url);
    if (pathname !== "/") destino.searchParams.set("volver", pathname + search);
    // 303: si era un POST, el navegador pide /login con GET.
    return sinSesion(NextResponse.redirect(destino, 303));
  }
}

function sinSesion(respuesta: NextResponse) {
  respuesta.cookies.delete(COOKIE_ACCESO);
  respuesta.cookies.delete(COOKIE_REFRESCO);
  return respuesta;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

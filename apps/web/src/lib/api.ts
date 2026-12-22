import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { API_URL, COOKIE_ACCESO } from "./cookies-sesion";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Petición sin sesión: para iniciar una y para la web pública. */
export async function apiPublica<T>(
  ruta: string,
  { method = "GET", body, token, visitante }: Opciones & Origen = {},
): Promise<T> {
  const respuesta = await pedir(ruta, { method, body, token, visitante });
  if (respuesta.status === 204) return undefined as T;
  return (await respuesta.json()) as T;
}

/** `body` se envía como JSON, salvo un `FormData` (archivos), que va tal cual. */
type Opciones = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
};

/** `visitante`: su dirección, para que la API limite a quien hace demasiadas consultas. */
type Origen = { token?: string; visitante?: string };

async function pedir(ruta: string, { method, body, token, visitante }: Opciones & Origen) {
  const esJson = body !== undefined && !(body instanceof FormData);
  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}/api${ruta}`, {
      method,
      headers: {
        ...(esJson && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(visitante && { "x-visitante": visitante }),
      },
      body: esJson ? JSON.stringify(body) : (body as FormData | undefined),
      cache: "no-store",
    });
  } catch {
    throw new ApiError(503, "No hay conexión con el servidor. Intenta de nuevo.");
  }
  if (!respuesta.ok) throw new ApiError(respuesta.status, await mensajeDe(respuesta));
  return respuesta;
}

/** Para los `route.ts` que entregan al navegador un archivo guardado en la API. */
export async function archivoDeApi(ruta: string): Promise<Response> {
  const token = (await cookies()).get(COOKIE_ACCESO)?.value;
  try {
    const { body, headers } = await pedir(ruta, { token });
    return new Response(body, {
      headers: {
        "Content-Type": headers.get("Content-Type") ?? "application/octet-stream",
        "Content-Disposition": headers.get("Content-Disposition") ?? "attachment",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 401) redirect("/login?vencida");
    return new Response(error.message, { status: error.status });
  }
}

/** Petición a la API a nombre del usuario. Si la sesión ya no vale, lleva a /login. */
export async function api<T>(ruta: string, opciones?: Opciones): Promise<T> {
  const token = (await cookies()).get(COOKIE_ACCESO)?.value;
  try {
    return await apiPublica<T>(ruta, { ...opciones, token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect("/login?vencida");
    }
    throw error;
  }
}

async function mensajeDe(respuesta: Response) {
  if (respuesta.status >= 500) return "El servidor tuvo un problema. Intenta de nuevo.";
  if (respuesta.status === 413) return "El archivo es demasiado grande.";
  if (respuesta.status === 403) return "No tienes permiso para hacer esto.";
  const cuerpo = (await respuesta.json().catch(() => null)) as {
    message?: string | string[];
  } | null;
  // Los mensajes escritos como frase completa se entienden sin el nombre del campo.
  return [cuerpo?.message ?? "No se pudo completar la operación."]
    .flat()
    .map((m) => (m.endsWith(".") ? m.replace(/^[\w.]+: /, "") : `${m}.`))
    .join(" ");
}

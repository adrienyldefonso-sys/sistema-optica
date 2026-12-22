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

/** Petición sin sesión: solo para iniciar una. */
export async function apiPublica<T>(
  ruta: string,
  { method = "GET", body, token }: Opciones & { token?: string } = {},
): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}/api${ruta}`, {
      method,
      headers: {
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError(503, "No hay conexión con el servidor. Intenta de nuevo.");
  }
  if (!respuesta.ok) throw new ApiError(respuesta.status, await mensajeDe(respuesta));
  if (respuesta.status === 204) return undefined as T;
  return (await respuesta.json()) as T;
}

type Opciones = { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown };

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
  if (respuesta.status === 403) return "No tienes permiso para hacer esto.";
  const cuerpo = (await respuesta.json().catch(() => null)) as {
    message?: string | string[];
  } | null;
  return [cuerpo?.message ?? "No se pudo completar la operación."].flat().join(". ");
}

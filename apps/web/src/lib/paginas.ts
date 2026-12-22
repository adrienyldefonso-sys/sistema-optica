import "server-only";
import { notFound } from "next/navigation";
import { ApiError } from "./api";

/** Para `api(...).catch(noEncontrado)`: un id que no existe muestra la página 404. */
export function noEncontrado(error: unknown): never {
  if (error instanceof ApiError && [400, 404].includes(error.status)) notFound();
  throw error;
}

/** Parámetros de una lista con buscador. */
export async function leerBusqueda(
  searchParams: Promise<Record<string, string | string[] | undefined>>,
) {
  const { buscar, pagina } = await searchParams;
  const texto = typeof buscar === "string" ? buscar.trim().slice(0, 100) : "";
  const numero = Math.min(100_000, Math.max(1, Math.trunc(Number(pagina)) || 1));
  const consulta = (n: number) =>
    new URLSearchParams({ ...(texto && { buscar: texto }), pagina: String(n) }).toString();
  return { texto, pagina: numero, consulta };
}

import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { headers } from "next/headers";
import { connection } from "next/server";
import type { ConfiguracionWeb } from "./agenda";
import { apiPublica } from "./api";

export const ETIQUETA_WEB = "web-publica";

export type Optica = Omit<ConfiguracionWeb, "duracionCita" | "mostrarPrecios"> & {
  sedes: { id: string; nombre: string; direccion: string | null }[];
};
export type Catalogo = {
  lunas: { id: string; nombre: string; material: string | null; tratamientos: string[] }[];
  monturas: {
    id: string;
    marca: string;
    modelo: string;
    color: string | null;
    material: string | null;
    talla: string | null;
    precio: string | null;
  }[];
};

async function leerOptica() {
  "use cache";
  cacheTag(ETIQUETA_WEB);
  cacheLife("minutes");
  return apiPublica<Optica>("/publico/optica");
}

async function leerCatalogo() {
  "use cache";
  cacheTag(ETIQUETA_WEB);
  cacheLife("minutes");
  return apiPublica<Catalogo>("/publico/catalogo");
}

/**
 * Se piden al recibir la visita, no al compilar: entonces no hay API. Si no
 * responde, la página se muestra igual, sin estos datos.
 */
export async function obtenerOptica(): Promise<Optica | null> {
  await connection();
  return leerOptica().catch(() => null);
}
export async function obtenerCatalogo(): Promise<Catalogo | null> {
  await connection();
  return leerCatalogo().catch(() => null);
}

/** El último valor lo escribe nuestro proxy; los anteriores los puede inventar el visitante. */
export async function visitante() {
  const reenviado = (await headers()).get("x-forwarded-for");
  return reenviado?.split(",").at(-1)?.trim();
}

/** Lo que el visitante encuentra ya escrito al abrir el chat. */
export const PEDIR_CITA = "Hola, quisiera reservar una cita para medirme la vista.";

export function enlaceWhatsapp(numero: string, mensaje: string) {
  const digitos = numero.replace(/\D/g, "");
  // Un celular peruano escrito sin código de país.
  const completo = digitos.length === 9 ? `51${digitos}` : digitos;
  return `https://wa.me/${completo}?text=${encodeURIComponent(mensaje)}`;
}

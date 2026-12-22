import "server-only";
import { ApiError } from "./api";

/** Lo que devuelve una acción de formulario a `useActionState`. */
export type Estado = {
  error?: string;
  exito?: string;
  /** Lo que se había escrito, para no perderlo cuando hay un error. */
  valores?: Record<string, string>;
};

/** Un campo vacío no es un cero: se envía sin valor y la API lo rechaza si hace falta. */
export const numero = (texto: string) => (texto.trim() === "" ? undefined : Number(texto));

export function textos(datos: FormData, ...campos: string[]) {
  return Object.fromEntries(
    campos.map((campo) => [campo, String(datos.get(campo) ?? "")]),
  );
}

/** Convierte un error de la API en un mensaje para el formulario; los demás siguen su curso. */
export function estadoDeError(error: unknown, valores?: Estado["valores"]): Estado {
  if (error instanceof ApiError) return { error: error.message, valores };
  throw error;
}

"use server";

import { cookies } from "next/headers";
import { api } from "@/lib/api";
import { cookiesDe, type Tokens } from "@/lib/cookies-sesion";
import { estadoDeError, textos, type Estado } from "@/lib/formularios";

export async function cambiarPassword(_: Estado, datos: FormData): Promise<Estado> {
  const { actual, nueva, repetida } = textos(datos, "actual", "nueva", "repetida");
  if (nueva !== repetida) return { error: "Las dos contraseñas nuevas no coinciden." };
  try {
    const tokens = await api<Tokens>("/auth/cambiar-password", {
      method: "POST",
      body: { actual, nueva },
    });
    const almacen = await cookies();
    for (const cookie of cookiesDe(tokens)) almacen.set(cookie);
  } catch (error) {
    return estadoDeError(error);
  }
  return { exito: "Contraseña cambiada. Se cerraron tus otras sesiones." };
}

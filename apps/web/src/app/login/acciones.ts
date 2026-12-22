"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiPublica } from "@/lib/api";
import { cookiesDe, esRutaInterna, type Tokens } from "@/lib/cookies-sesion";
import { estadoDeError, textos, type Estado } from "@/lib/formularios";

export async function iniciarSesion(_: Estado, datos: FormData): Promise<Estado> {
  const { email, password, volver } = textos(datos, "email", "password", "volver");
  let tokens: Tokens;
  try {
    tokens = await apiPublica<Tokens>("/auth/login", {
      method: "POST",
      body: { email, password },
    });
  } catch (error) {
    return estadoDeError(error, { email });
  }
  const almacen = await cookies();
  for (const cookie of cookiesDe(tokens)) almacen.set(cookie);
  redirect(esRutaInterna(volver) ? volver : "/inicio");
}

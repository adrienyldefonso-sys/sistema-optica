"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { COOKIE_ACCESO, COOKIE_REFRESCO } from "@/lib/cookies-sesion";

export async function cerrarSesion() {
  const almacen = await cookies();
  const refreshToken = almacen.get(COOKIE_REFRESCO)?.value;
  if (refreshToken) {
    try {
      await api("/auth/logout", { method: "POST", body: { refreshToken } });
    } catch (error) {
      // Sin conexión con la API igual se cierra la sesión en este equipo.
      if (!(error instanceof ApiError)) throw error;
    }
  }
  almacen.delete(COOKIE_ACCESO);
  almacen.delete(COOKIE_REFRESCO);
  redirect("/login");
}

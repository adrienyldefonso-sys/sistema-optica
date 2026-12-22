"use client";

import { useActionState, type ReactNode } from "react";
import type { Estado } from "@/lib/formularios";
import { Aviso, Boton } from "./ui";

/** Un botón que ejecuta una acción del servidor y muestra su error debajo. */
export function AccionBoton({
  accion,
  variante = "secundario",
  children,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  variante?: "primario" | "secundario";
  children: ReactNode;
}) {
  const [estado, ejecutar, pendiente] = useActionState(accion, {});
  return (
    <form action={ejecutar} className="flex flex-col items-start gap-2">
      <Boton type="submit" variante={variante} disabled={pendiente}>
        {pendiente ? "Un momento…" : children}
      </Boton>
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado.exito && <Aviso tipo="exito">{estado.exito}</Aviso>}
    </form>
  );
}

"use client";

import { useActionState, type ReactNode } from "react";
import type { Estado } from "@/lib/formularios";
import { Aviso, Boton } from "./ui";

/**
 * Formulario conectado a una acción del servidor: muestra su error o éxito y
 * evita el doble envío. `children` recibe lo escrito si la acción falló.
 */
export function Formulario({
  accion,
  enviar,
  variante,
  children,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  enviar: string;
  variante?: "primario" | "secundario";
  children?: ReactNode | ((valores: Record<string, string>) => ReactNode);
}) {
  const [estado, ejecutar, pendiente] = useActionState(accion, {});
  return (
    <form action={ejecutar} className="flex flex-col gap-4">
      {typeof children === "function" ? children(estado.valores ?? {}) : children}
      {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
      {estado.exito && <Aviso tipo="exito">{estado.exito}</Aviso>}
      <Boton type="submit" variante={variante} disabled={pendiente} className="self-start">
        {pendiente ? "Un momento…" : enviar}
      </Boton>
    </form>
  );
}

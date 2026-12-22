"use client";

import { Formulario } from "@/componentes/formulario";
import { Campo } from "@/componentes/ui";
import type { Estado } from "@/lib/formularios";

export function FormularioCierre({
  accion,
  enviar,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  enviar: string;
}) {
  return (
    <Formulario accion={accion} enviar={enviar} variante="secundario">
      {(valores) => (
        <Campo
          etiqueta="Motivo"
          name="motivo"
          defaultValue={valores.motivo}
          minLength={3}
          maxLength={200}
          autoComplete="off"
          required
        />
      )}
    </Formulario>
  );
}

"use client";

import { Formulario } from "@/componentes/formulario";
import type { Estado } from "@/lib/formularios";
import { RejillaCantidades } from "../../rejilla";

export function FormularioConteo({
  accion,
  esferas,
  cilindros,
  contado,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  esferas: number[];
  cilindros: number[];
  contado: Record<string, string>;
}) {
  return (
    <Formulario accion={accion} enviar="Guardar conteo">
      {(valores) => (
        <>
          <p>
            Escribe las unidades que encuentres en cada medida, y 0 si no hay ninguna. Puedes
            guardar y seguir después.
          </p>
          <RejillaCantidades
            esferas={esferas}
            cilindros={cilindros}
            valores={{ ...contado, ...valores }}
          />
        </>
      )}
    </Formulario>
  );
}

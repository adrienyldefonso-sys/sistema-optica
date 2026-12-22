"use client";

import { Formulario } from "@/componentes/formulario";
import { Campo } from "@/componentes/ui";
import type { Estado } from "@/lib/formularios";
import { RejillaCantidades } from "../../../inventario/rejilla";

export function FormularioLunas({
  accion,
  esferas,
  cilindros,
  cantidades,
  costo,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  esferas: number[];
  cilindros: number[];
  cantidades: Record<string, string>;
  costo?: string;
}) {
  return (
    <Formulario accion={accion} enviar="Guardar en la orden">
      {(valores) => (
        <>
          <div className="max-w-xs">
            <Campo
              etiqueta="Costo por unidad con IGV (S/)"
              ayuda="Si alguna medida cuesta distinto, lo corriges al recibirla."
              name="costoUnitario"
              type="number"
              step="0.01"
              min={0}
              max={100000}
              defaultValue={valores.costoUnitario ?? costo}
              required
            />
          </div>
          <RejillaCantidades
            esferas={esferas}
            cilindros={cilindros}
            valores={{ ...cantidades, ...valores }}
          />
        </>
      )}
    </Formulario>
  );
}

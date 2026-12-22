"use client";

import { Formulario } from "@/componentes/formulario";
import { Campo, Seleccion } from "@/componentes/ui";
import type { Estado } from "@/lib/formularios";
import { TIPOS_MOVIMIENTO } from "@/lib/lunas";

const TIPOS = (["ROTURA", "MERMA", "GARANTIA"] as const).map(
  (tipo): [string, string] => [tipo, TIPOS_MOVIMIENTO[tipo]],
);

export function FormularioSalida({
  accion,
  stock,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  stock: number;
}) {
  if (stock === 0) return <p className="text-tenue">No quedan unidades que retirar.</p>;
  return (
    <Formulario accion={accion} enviar="Registrar salida">
      {(valores) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Seleccion
              etiqueta="Razón"
              name="tipo"
              opciones={TIPOS}
              defaultValue={valores.tipo ?? "ROTURA"}
            />
            <Campo
              etiqueta="Unidades"
              name="cantidad"
              type="number"
              min={1}
              max={stock}
              defaultValue={valores.cantidad ?? 1}
              required
            />
          </div>
          <Campo
            etiqueta="Motivo"
            name="motivo"
            placeholder="Qué pasó, o el número de orden"
            defaultValue={valores.motivo}
            minLength={3}
            maxLength={200}
            required
          />
        </>
      )}
    </Formulario>
  );
}

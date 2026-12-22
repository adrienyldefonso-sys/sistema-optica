"use client";

import { Formulario } from "@/componentes/formulario";
import { Tabla } from "@/componentes/ui";
import type { Estado } from "@/lib/formularios";

const casilla = "h-11 rounded border border-linea bg-white px-2 text-right";

export type FilaArticulo = {
  id: string;
  nombre: string;
  detalle: string;
  stock?: number;
  cantidad: string;
  costo: string;
};

export function FormularioArticulos({
  accion,
  filas,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  filas: FilaArticulo[];
}) {
  return (
    <Formulario accion={accion} enviar="Guardar en la orden">
      {(valores) => (
        <Tabla columnas={["Artículo", "Stock", "Pedir", "Costo con IGV (S/)"]}>
          {filas.map(({ id, nombre, detalle, stock, cantidad, costo }) => (
            <tr key={id} className="tabular-nums">
              <td>
                {nombre}
                <span className="block text-sm text-tenue">{detalle}</span>
              </td>
              <td>{stock ?? "—"}</td>
              <td>
                <input
                  name={`cantidad:${id}`}
                  aria-label={`Unidades de ${nombre}`}
                  type="number"
                  min={0}
                  max={10000}
                  defaultValue={valores[`cantidad:${id}`] ?? cantidad}
                  className={`${casilla} w-20`}
                />
              </td>
              <td>
                <input
                  name={`costo:${id}`}
                  aria-label={`Costo de ${nombre}`}
                  type="number"
                  min={0}
                  step="0.01"
                  defaultValue={valores[`costo:${id}`] ?? costo}
                  className={`${casilla} w-28`}
                  required
                />
              </td>
            </tr>
          ))}
        </Tabla>
      )}
    </Formulario>
  );
}

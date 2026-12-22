"use client";

import { Formulario } from "@/componentes/formulario";
import { Campo, Tabla } from "@/componentes/ui";
import type { LineaCompra } from "@/lib/compras";
import type { Estado } from "@/lib/formularios";
import { textoMedida, TIPOS_VISION } from "@/lib/lunas";

const casilla = "h-11 rounded border border-linea bg-white px-2 text-right";

export function FormularioRecepcion({
  accion,
  lineas,
}: {
  accion: (estado: Estado, datos: FormData) => Promise<Estado>;
  lineas: LineaCompra[];
}) {
  return (
    <Formulario accion={accion} enviar="Registrar lo que llegó">
      {(valores) => (
        <>
          <div className="max-w-xs">
            <Campo
              etiqueta="Factura, boleta o guía"
              name="documento"
              defaultValue={valores.documento}
              maxLength={60}
              autoComplete="off"
              required
            />
          </div>
          <p className="text-sm text-tenue">
            Las cantidades vienen con lo que falta: corrige solo lo que llegó distinto y pon 0 en lo
            que no llegó.
          </p>
          <Tabla columnas={["Luna", "Falta", "Llegó", "Costo con IGV (S/)"]}>
            {lineas.map(({ id, cantidad, recibido, costoUnitario, lunaVariante: luna }) => {
              const nombre = `${luna.calidad.nombre}, ${textoMedida(luna)}`;
              return (
                <tr key={id} className="tabular-nums">
                  <td>
                    {textoMedida(luna)}
                    <span className="block text-sm text-tenue">
                      {luna.calidad.nombre} · {TIPOS_VISION[luna.tipoVision]}
                    </span>
                  </td>
                  <td>{cantidad - recibido}</td>
                  <td>
                    <input
                      name={`cantidad:${id}`}
                      aria-label={`Unidades que llegaron de ${nombre}`}
                      type="number"
                      min={0}
                      max={cantidad - recibido}
                      defaultValue={valores[`cantidad:${id}`] ?? cantidad - recibido}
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
                      defaultValue={valores[`costo:${id}`] ?? Number(costoUnitario).toFixed(2)}
                      className={`${casilla} w-28`}
                      required
                    />
                  </td>
                </tr>
              );
            })}
          </Tabla>
        </>
      )}
    </Formulario>
  );
}

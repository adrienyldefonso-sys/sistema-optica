import type { KeyboardEvent, ReactNode } from "react";
import { claveMedida, dioptria } from "@/lib/lunas";

/** Grilla esfera (filas) × cilindro (columnas), con los encabezados siempre a la vista. */
export function Rejilla({
  esferas,
  cilindros,
  celda,
}: {
  esferas: number[];
  cilindros: number[];
  celda: (clave: string, medida: string) => ReactNode;
}) {
  const cabecera = "sticky bg-white px-3 py-2 font-medium whitespace-nowrap";
  return (
    <div className="max-h-[70vh] overflow-auto rounded-lg border border-linea bg-white">
      <table className="border-separate border-spacing-0.5 text-center tabular-nums">
        <thead className="text-sm">
          <tr>
            <th scope="col" className={`${cabecera} top-0 left-0 z-20 text-left text-tenue`}>
              Esf \ Cil
            </th>
            {cilindros.map((cilindro) => (
              <th key={cilindro} scope="col" className={`${cabecera} top-0 z-10`}>
                {dioptria(cilindro)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {esferas.map((esfera) => (
            <tr key={esfera}>
              <th scope="row" className={`${cabecera} left-0 z-10 text-right text-sm`}>
                {dioptria(esfera)}
              </th>
              {cilindros.map((cilindro) => (
                <td key={cilindro} className="p-0">
                  {celda(
                    claveMedida({ esfera, cilindro }),
                    `Esfera ${dioptria(esfera)}, cilindro ${dioptria(cilindro)}`,
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Enter baja a la casilla siguiente, como en una hoja de cálculo, en vez de enviar el formulario. */
function bajar(evento: KeyboardEvent<HTMLInputElement>) {
  if (evento.key !== "Enter") return;
  evento.preventDefault();
  const celda = evento.currentTarget.closest("td");
  const fila = celda?.closest("tr")?.nextElementSibling as HTMLTableRowElement | null;
  if (celda) fila?.cells[celda.cellIndex]?.querySelector("input")?.focus();
}

/** Grilla para escribir cantidades (solo en formularios de cliente). Cada casilla se envía como `m:esfera/cilindro`. */
export function RejillaCantidades({
  esferas,
  cilindros,
  valores,
}: {
  esferas: number[];
  cilindros: number[];
  valores: Record<string, string>;
}) {
  return (
    <Rejilla
      esferas={esferas}
      cilindros={cilindros}
      celda={(clave, medida) => (
        <input
          name={`m:${clave}`}
          aria-label={medida}
          defaultValue={valores[`m:${clave}`] ?? ""}
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={5}
          autoComplete="off"
          onKeyDown={bajar}
          className="h-11 w-16 rounded border border-linea bg-white text-center"
        />
      )}
    />
  );
}

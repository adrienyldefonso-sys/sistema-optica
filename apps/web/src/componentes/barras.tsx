import { fechaDia } from "@/lib/fechas";
import { soles } from "@/lib/lunas";
import type { VentasDia } from "@/lib/reportes";

const corto = (dia: string) => `${dia.slice(8)}/${dia.slice(5, 7)}`;

/** Ventas por día. Cada barra muestra su importe al pasar el cursor o tocarla. */
export function BarrasPorDia({ dias }: { dias: VentasDia[] }) {
  const mayor = Math.max(...dias.map((d) => Number(d.neto)), 0);
  // Con muchos días, solo algunas fechas caben debajo.
  const cada = Math.ceil(dias.length / 7);
  return (
    <figure>
      <figcaption className="mb-6 text-sm text-tenue">
        Ventas por día{mayor > 0 && `. El mejor: ${soles(mayor)}`}
      </figcaption>
      <ul className="flex h-40 items-end gap-0.5 border-b border-linea">
        {dias.map((d, i) => {
          const texto = `${fechaDia(d.dia)}: ${soles(d.neto)} en ${d.ventas} ${d.ventas === 1 ? "venta" : "ventas"}`;
          return (
            <li
              key={d.dia}
              tabIndex={0}
              aria-label={texto}
              className="group relative flex h-full min-w-0 flex-1 items-end justify-center"
            >
              <span
                className="w-full max-w-8 rounded-t bg-marca group-hover:bg-marca-fuerte group-focus:bg-marca-fuerte"
                style={{
                  height: mayor > 0 ? `${(Number(d.neto) / mayor) * 100}%` : 0,
                  minHeight: Number(d.neto) > 0 ? 2 : 0,
                }}
              />
              <span
                aria-hidden
                className={`pointer-events-none absolute -top-5 z-10 hidden rounded bg-tinta px-2 py-1 text-sm whitespace-nowrap text-white group-hover:block group-focus:block ${
                  i < dias.length / 3 ? "left-0" : i > (dias.length * 2) / 3 ? "right-0" : ""
                }`}
              >
                {texto}
              </span>
            </li>
          );
        })}
      </ul>
      <div aria-hidden className="mt-1 flex gap-0.5 text-xs text-tenue">
        {dias.map((d, i) => (
          <span key={d.dia} className="flex min-w-0 flex-1 justify-center whitespace-nowrap">
            {(dias.length - 1 - i) % cada === 0 && corto(d.dia)}
          </span>
        ))}
      </div>
    </figure>
  );
}

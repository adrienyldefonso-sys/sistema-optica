import Link from "next/link";
import { Boton, Campo, claseBoton } from "@/componentes/ui";
import { hoy } from "@/lib/fechas";

type Parametros = Record<string, string | string[] | undefined>;

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const DIA = 86_400_000;

const sumar = (dia: string, dias: number) =>
  new Date(Date.parse(`${dia}T00:00:00Z`) + dias * DIA).toISOString().slice(0, 10);

/** Periodo elegido en la dirección; por defecto, el mes en curso. Se limita a un año. */
export function leerPeriodo({ desde, hasta }: Parametros) {
  const valida = (v: unknown): v is string =>
    typeof v === "string" && FECHA.test(v) && !Number.isNaN(Date.parse(v));
  const fin = valida(hasta) ? hasta : hoy();
  const inicio = valida(desde) ? desde : `${fin.slice(0, 8)}01`;
  const [a, b] = inicio <= fin ? [inicio, fin] : [fin, inicio];
  const minimo = sumar(b, -366);
  return { desde: a < minimo ? minimo : a, hasta: b };
}

export function SelectorPeriodo({
  ruta,
  desde,
  hasta,
}: {
  ruta: string;
  desde: string;
  hasta: string;
}) {
  const actual = hoy();
  const inicioDeMes = `${actual.slice(0, 8)}01`;
  const finDelAnterior = sumar(inicioDeMes, -1);
  const atajos = [
    { nombre: "Hoy", desde: actual, hasta: actual },
    { nombre: "7 días", desde: sumar(actual, -6), hasta: actual },
    { nombre: "Este mes", desde: inicioDeMes, hasta: actual },
    { nombre: "Mes pasado", desde: `${finDelAnterior.slice(0, 8)}01`, hasta: finDelAnterior },
  ];
  return (
    <div className="mb-6 flex flex-col gap-4 print:hidden">
      <form className="grid items-end gap-4 sm:grid-cols-[12rem_12rem_auto] sm:justify-start">
        <Campo key={`d${desde}`} etiqueta="Desde" name="desde" type="date" defaultValue={desde} />
        <Campo key={`h${hasta}`} etiqueta="Hasta" name="hasta" type="date" defaultValue={hasta} />
        <Boton type="submit" variante="secundario">
          Ver
        </Boton>
      </form>
      <p className="flex flex-wrap gap-2">
        {atajos.map((a) => {
          const activo = a.desde === desde && a.hasta === hasta;
          return (
            <Link
              key={a.nombre}
              href={`${ruta}?${new URLSearchParams({ desde: a.desde, hasta: a.hasta })}`}
              aria-current={activo ? "true" : undefined}
              className={claseBoton(activo ? "primario" : "secundario")}
            >
              {a.nombre}
            </Link>
          );
        })}
      </p>
    </div>
  );
}

/** Los días del periodo sin ventas también se dibujan, en cero. */
export function completarDias<T extends { dia: string }>(
  { desde, hasta }: { desde: string; hasta: string },
  dias: T[],
  vacio: Omit<T, "dia">,
) {
  const porDia = new Map(dias.map((d) => [d.dia, d]));
  const todos: T[] = [];
  for (let dia = desde; dia <= hasta; dia = sumar(dia, 1)) {
    todos.push(porDia.get(dia) ?? ({ ...vacio, dia } as T));
  }
  return todos;
}

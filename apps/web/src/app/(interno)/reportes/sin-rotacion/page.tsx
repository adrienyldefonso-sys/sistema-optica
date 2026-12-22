import Link from "next/link";
import { Dato } from "@/componentes/dato";
import { Boton, claseEnlace, Seleccion, Tabla, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { diaDe, fechaDia } from "@/lib/fechas";
import { soles, textoMedida, TIPOS_VISION } from "@/lib/lunas";
import type { SinRotacion } from "@/lib/reportes";
import { exigirPermiso } from "@/lib/usuario";

const PLAZOS: [string, string][] = [
  ["30", "30 días"],
  ["60", "60 días"],
  ["90", "3 meses"],
  ["180", "6 meses"],
  ["365", "1 año"],
];
const MAXIMO = 300;

const ultima = (fecha: string | null) => (fecha ? fechaDia(diaDe(fecha)) : "Nunca se vendió");

export default async function SinRotar({ searchParams }: PageProps<"/reportes/sin-rotacion">) {
  const { dias } = await searchParams;
  await exigirPermiso("reportes");
  const plazo = PLAZOS.find(([valor]) => valor === dias)?.[0] ?? "90";
  const { lunas, articulos } = await api<SinRotacion>(`/reportes/sin-rotacion?dias=${plazo}`);
  const valor = (filas: { valor: string }[]) =>
    soles(filas.reduce((suma, f) => suma + Number(f.valor), 0));
  return (
    <>
      <Titulo>Productos sin rotación</Titulo>
      <form className="mb-6 grid items-end gap-4 sm:grid-cols-[14rem_auto] sm:justify-start">
        <Seleccion
          etiqueta="Con stock y sin ventas hace"
          name="dias"
          opciones={PLAZOS}
          defaultValue={plazo}
        />
        <Boton type="submit" variante="secundario">
          Ver
        </Boton>
      </form>
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <Dato
          nombre="Dinero detenido en lunas"
          valor={valor(lunas)}
          detalle={`${lunas.length} ${lunas.length === 1 ? "medida" : "medidas"}`}
        />
        <Dato
          nombre="Dinero detenido en monturas y accesorios"
          valor={valor(articulos)}
          detalle={`${articulos.length} ${articulos.length === 1 ? "artículo" : "artículos"}`}
        />
      </div>
      {lunas.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-semibold">Lunas</h2>
          <Tabla columnas={["Medida", "Calidad", "Stock", "Valor", "Última venta"]}>
            {lunas.slice(0, MAXIMO).map((l) => (
              <tr key={l.id} className="tabular-nums">
                <td className="whitespace-nowrap">
                  <Link href={`/inventario/lunas/${l.id}`} prefetch={false} className={claseEnlace}>
                    {textoMedida(l)}
                  </Link>
                </td>
                <td>
                  {l.calidad} · {TIPOS_VISION[l.tipoVision]}
                </td>
                <td>{l.stock}</td>
                <td>{soles(l.valor)}</td>
                <td>{ultima(l.ultimaVenta)}</td>
              </tr>
            ))}
          </Tabla>
          {lunas.length > MAXIMO && (
            <p className="mt-3 text-sm text-tenue">
              Se muestran las {MAXIMO} de mayor valor, de {lunas.length}.
            </p>
          )}
        </section>
      )}
      {articulos.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Monturas y accesorios</h2>
          <Tabla columnas={["Artículo", "Código", "Stock", "Valor", "Última venta"]}>
            {articulos.slice(0, MAXIMO).map((a) => (
              <tr key={a.id} className="tabular-nums">
                <td>{a.nombre}</td>
                <td>{a.codigoBarras}</td>
                <td>{a.stock}</td>
                <td>{soles(a.valor)}</td>
                <td>{ultima(a.ultimaVenta)}</td>
              </tr>
            ))}
          </Tabla>
          {articulos.length > MAXIMO && (
            <p className="mt-3 text-sm text-tenue">
              Se muestran los {MAXIMO} de mayor valor, de {articulos.length}.
            </p>
          )}
        </section>
      )}
      <p className="mt-6 text-sm text-tenue">
        No aparece lo que ingresó por primera vez dentro del plazo. El valor es a costo promedio.
      </p>
    </>
  );
}

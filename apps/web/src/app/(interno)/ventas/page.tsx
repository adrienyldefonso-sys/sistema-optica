import Link from "next/link";
import { Paginacion } from "@/componentes/paginacion";
import {
  Boton,
  Campo,
  claseBoton,
  claseEnlace,
  Etiqueta,
  Seleccion,
  Tabla,
  Titulo,
} from "@/componentes/ui";
import { api } from "@/lib/api";
import { ESTADOS_VENTA, nombreCompleto } from "@/lib/clinica";
import { fechaHora, ponerRango } from "@/lib/fechas";
import { soles } from "@/lib/lunas";
import { exigirPermiso } from "@/lib/usuario";
import { numeroVenta, TONOS_VENTA, type PaginaVentas } from "@/lib/ventas";

const FILTROS = ["buscar", "estado", "desde", "hasta"] as const;

export default async function Ventas({ searchParams }: PageProps<"/ventas">) {
  const parametros = await searchParams;
  await exigirPermiso("ventas");
  const filtros = Object.fromEntries(
    FILTROS.flatMap((nombre) => {
      const valor = parametros[nombre];
      return typeof valor === "string" && valor ? [[nombre, valor.slice(0, 100)]] : [];
    }),
  ) as Partial<Record<(typeof FILTROS)[number], string>>;
  const pagina = Math.max(1, Math.trunc(Number(parametros.pagina)) || 1);
  const consulta = new URLSearchParams({ pagina: String(pagina) });
  if (filtros.buscar) consulta.set("buscar", filtros.buscar);
  if (filtros.estado) consulta.set("estado", filtros.estado);
  ponerRango(consulta, filtros.desde, filtros.hasta);
  const { ventas, total, paginas } = await api<PaginaVentas>(`/ventas?${consulta}`);
  return (
    <>
      <Titulo
        accion={
          <Link href="/ventas/nueva" className={claseBoton()}>
            Nueva venta
          </Link>
        }
      >
        Ventas y cotizaciones
      </Titulo>
      <form role="search" className="mb-6 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Campo
          etiqueta="Paciente o número"
          name="buscar"
          type="search"
          defaultValue={filtros.buscar}
          maxLength={100}
          autoComplete="off"
        />
        <Seleccion
          etiqueta="Estado"
          name="estado"
          vacio="Todos"
          opciones={Object.entries(ESTADOS_VENTA)}
          defaultValue={filtros.estado ?? ""}
        />
        <Campo etiqueta="Desde" name="desde" type="date" defaultValue={filtros.desde} />
        <Campo etiqueta="Hasta" name="hasta" type="date" defaultValue={filtros.hasta} />
        <Boton type="submit" variante="secundario">
          Filtrar
        </Boton>
      </form>
      {ventas.length === 0 ? (
        <p className="text-tenue">
          {Object.keys(filtros).length > 0
            ? "Ninguna venta coincide con la búsqueda."
            : "Aún no hay ventas ni cotizaciones."}
        </p>
      ) : (
        <>
          <Tabla columnas={["Número", "Fecha", "Cliente", "Total", "Saldo", "Estado"]}>
            {ventas.map((v) => (
              <tr key={v.id}>
                <td className="whitespace-nowrap">
                  <Link href={`/ventas/${v.id}`} className={claseEnlace}>
                    {numeroVenta(v.numero)}
                  </Link>
                </td>
                <td className="whitespace-nowrap">{fechaHora(v.fecha)}</td>
                <td>{v.paciente ? nombreCompleto(v.paciente) : "Mostrador"}</td>
                <td className="whitespace-nowrap tabular-nums">{soles(v.total)}</td>
                <td className="whitespace-nowrap tabular-nums">
                  {Number(v.saldo) > 0 ? soles(v.saldo) : "—"}
                </td>
                <td>
                  <Etiqueta tono={TONOS_VENTA[v.estado]}>{ESTADOS_VENTA[v.estado]}</Etiqueta>
                </td>
              </tr>
            ))}
          </Tabla>
          <Paginacion
            {...{ pagina, paginas, total }}
            nombre={["venta", "ventas"]}
            irA={(n) => `/ventas?${new URLSearchParams({ ...filtros, pagina: String(n) })}`}
          />
        </>
      )}
    </>
  );
}

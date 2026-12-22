import Link from "next/link";
import { Paginacion } from "@/componentes/paginacion";
import {
  Boton,
  Campo,
  claseBoton,
  Etiqueta,
  Panel,
  Seleccion,
  Tabla,
  Titulo,
} from "@/componentes/ui";
import { api } from "@/lib/api";
import {
  nombreArticulo,
  rasgos,
  TIPOS_ARTICULO,
  type ArticuloDetalle,
} from "@/lib/articulos";
import { fechaDia, hoy } from "@/lib/fechas";
import { soles, type PaginaMovimientos, type Proveedor } from "@/lib/lunas";
import { leerBusqueda, noEncontrado } from "@/lib/paginas";
import { exigirPermiso, puede } from "@/lib/usuario";
import { TablaMovimientos } from "../../tabla-movimientos";
import { Conteo, Ingreso, Salida } from "./movimientos";

export default async function DetalleArticulo({
  params,
  searchParams,
}: PageProps<"/inventario/articulos/[id]">) {
  const [{ id }, { pagina }] = await Promise.all([params, leerBusqueda(searchParams)]);
  const usuario = await exigirPermiso("inventario");
  const gestiona = puede(usuario, "inventario", "gestionar");
  const ruta = `/articulos/${encodeURIComponent(id)}`;
  const articulo = await api<ArticuloDetalle>(ruta).catch(noEncontrado);
  const [{ registros, total, paginas }, proveedores] = await Promise.all([
    api<PaginaMovimientos>(`${ruta}/movimientos?pagina=${pagina}`),
    gestiona ? api<Proveedor[]>("/proveedores") : [],
  ]);
  const datos = [
    ["Stock", articulo.stock],
    ["Precio", soles(articulo.precio)],
    ...(articulo.costoPromedio === undefined
      ? []
      : [["Costo promedio", soles(articulo.costoPromedio)]]),
    ["Stock mínimo", articulo.stockMinimo || "Sin definir"],
  ];
  return (
    <>
      <Titulo
        accion={
          gestiona && (
            <Link
              href={`/inventario/articulos/${articulo.id}/editar`}
              className={claseBoton("secundario")}
            >
              Editar
            </Link>
          )
        }
      >
        {nombreArticulo(articulo)}
      </Titulo>
      <p className="-mt-4 mb-6 text-tenue">
        {[TIPOS_ARTICULO[articulo.tipo], rasgos(articulo), articulo.codigoBarras]
          .filter(Boolean)
          .join(" · ")}{" "}
        {!articulo.activo && <Etiqueta tono="error">Fuera de venta</Etiqueta>}
      </p>
      <dl className="mb-6 flex flex-wrap gap-x-10 gap-y-4">
        {datos.map(([nombre, valor]) => (
          <div key={nombre}>
            <dt className="text-sm text-tenue">{nombre}</dt>
            <dd className="text-2xl font-semibold tabular-nums">{valor}</dd>
          </div>
        ))}
      </dl>
      {articulo.porLote && articulo.lotes.length > 0 && (
        <div className="mb-6 max-w-2xl">
          <Tabla columnas={["Lote", "Vence", "Unidades"]}>
            {articulo.lotes.map((lote) => (
              <tr key={lote.id}>
                <td>{lote.codigo}</td>
                <td>
                  {fechaDia(lote.vence)}{" "}
                  {lote.vence.slice(0, 10) < hoy() && <Etiqueta tono="error">Vencido</Etiqueta>}
                </td>
                <td className="tabular-nums">{lote.stock}</td>
              </tr>
            ))}
          </Tabla>
        </div>
      )}
      <div className="mb-6 grid items-start gap-6 lg:grid-cols-2">
        {gestiona && (
          <>
            <Panel titulo="Registrar ingreso">
              <Ingreso articulo={articulo} proveedores={proveedores} />
            </Panel>
            <Panel titulo="Registrar salida">
              <Salida articulo={articulo} />
            </Panel>
            <Panel titulo="Conteo físico">
              <Conteo articulo={articulo} />
            </Panel>
          </>
        )}
        <Panel titulo="Etiquetas con código de barras">
          <form
            action={`/inventario/articulos/${articulo.id}/etiquetas`}
            target="_blank"
            className="grid items-end gap-4 sm:grid-cols-[1fr_2fr_auto]"
          >
            <Campo
              etiqueta="Cantidad"
              name="cantidad"
              type="number"
              min={1}
              max={200}
              defaultValue={Math.min(200, Math.max(1, articulo.stock))}
              required
            />
            <Seleccion
              etiqueta="Papel"
              name="formato"
              opciones={[
                ["rollo", "Rollo de 50 × 25 mm"],
                ["a4", "Hoja A4, 44 etiquetas"],
              ]}
              defaultValue="rollo"
            />
            <Boton type="submit" variante="secundario">
              Imprimir
            </Boton>
          </form>
        </Panel>
      </div>
      <h2 className="mb-3 text-lg font-semibold">Kardex</h2>
      {registros.length === 0 ? (
        <p className="text-tenue">Este artículo todavía no tiene movimientos.</p>
      ) : (
        <>
          <TablaMovimientos movimientos={registros} conCosto={gestiona} />
          <Paginacion
            {...{ pagina, paginas, total }}
            irA={(n) => `/inventario/articulos/${articulo.id}?pagina=${n}`}
          />
        </>
      )}
    </>
  );
}

import Link from "next/link";
import { Paginacion } from "@/componentes/paginacion";
import {
  Boton,
  Campo,
  Casilla,
  claseBoton,
  claseEnlace,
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
  type Articulo,
  type Lote,
  type PaginaArticulos,
} from "@/lib/articulos";
import { fechaDia, hoy } from "@/lib/fechas";
import { soles } from "@/lib/lunas";
import { leerBusqueda } from "@/lib/paginas";
import { exigirPermiso, puede } from "@/lib/usuario";

export default async function Articulos({ searchParams }: PageProps<"/inventario/articulos">) {
  const parametros = await searchParams;
  const { texto, pagina } = await leerBusqueda(searchParams);
  const usuario = await exigirPermiso("inventario");
  const tipo = typeof parametros.tipo === "string" ? parametros.tipo : "";
  const inactivos = parametros.inactivos === "on";
  const consulta = (n: number) =>
    new URLSearchParams({
      ...(texto && { buscar: texto }),
      ...(tipo in TIPOS_ARTICULO && { tipo }),
      pagina: String(n),
    });
  const enlace = (n: number) =>
    `/inventario/articulos?${consulta(n)}${inactivos ? "&inactivos=on" : ""}`;
  const [{ articulos, total, paginas }, alertas] = await Promise.all([
    api<PaginaArticulos>(`/articulos?${consulta(pagina)}&inactivos=${inactivos}`),
    api<{ bajos: Articulo[]; porVencer: (Lote & { articulo: Articulo })[] }>("/articulos/alertas"),
  ]);
  return (
    <>
      <Titulo
        accion={
          puede(usuario, "inventario", "gestionar") && (
            <Link href="/inventario/articulos/nuevo" className={claseBoton()}>
              Nuevo artículo
            </Link>
          )
        }
      >
        Monturas y accesorios
      </Titulo>
      {alertas.bajos.length + alertas.porVencer.length > 0 && (
        <div className="mb-6">
          <Panel>
            <details>
              <summary className="cursor-pointer font-medium text-alerta">
                {[
                  alertas.bajos.length > 0 && `${alertas.bajos.length} por reponer`,
                  alertas.porVencer.length > 0 &&
                    `${alertas.porVencer.length} ${alertas.porVencer.length === 1 ? "lote vencido o por vencer" : "lotes vencidos o por vencer"}`,
                ]
                  .filter(Boolean)
                  .join(" y ")}
              </summary>
              <ul className="mt-3 flex flex-col gap-2">
                {alertas.bajos.map((a) => (
                  <li key={a.id}>
                    <Link href={`/inventario/articulos/${a.id}`} className={claseEnlace}>
                      {nombreArticulo(a)}
                    </Link>
                    : quedan {a.stock}, mínimo {a.stockMinimo}
                  </li>
                ))}
                {alertas.porVencer.map((l) => (
                  <li key={l.id}>
                    <Link href={`/inventario/articulos/${l.articulo.id}`} className={claseEnlace}>
                      {nombreArticulo(l.articulo)}
                    </Link>
                    : lote {l.codigo}, {l.stock} {l.stock === 1 ? "unidad" : "unidades"},{" "}
                    {l.vence.slice(0, 10) < hoy() ? "venció" : "vence"} el {fechaDia(l.vence)}
                  </li>
                ))}
              </ul>
            </details>
          </Panel>
        </div>
      )}
      <form
        role="search"
        className="mb-6 grid items-end gap-4 sm:grid-cols-[2fr_1fr_auto_auto]"
      >
        <Campo
          key={texto}
          etiqueta="Marca, modelo, color o código de barras"
          name="buscar"
          type="search"
          defaultValue={texto}
          maxLength={100}
          autoComplete="off"
        />
        <Seleccion
          etiqueta="Tipo"
          name="tipo"
          vacio="Todos"
          opciones={Object.entries(TIPOS_ARTICULO)}
          defaultValue={tipo}
        />
        <Casilla etiqueta="Fuera de venta" name="inactivos" defaultChecked={inactivos} />
        <Boton type="submit" variante="secundario">
          Buscar
        </Boton>
      </form>
      {articulos.length === 0 ? (
        <p className="text-tenue">
          {texto || tipo || inactivos
            ? "Ningún artículo coincide con la búsqueda."
            : "Aún no hay monturas ni accesorios."}
        </p>
      ) : (
        <>
          <Tabla columnas={["Artículo", "Tipo", "Código", "Precio", "Stock"]}>
            {articulos.map((a) => (
              <tr key={a.id}>
                <td>
                  <Link href={`/inventario/articulos/${a.id}`} className={claseEnlace}>
                    {nombreArticulo(a)}
                  </Link>
                  <span className="block text-sm text-tenue">{rasgos(a)}</span>
                </td>
                <td>{TIPOS_ARTICULO[a.tipo]}</td>
                <td className="tabular-nums">{a.codigoBarras}</td>
                <td className="whitespace-nowrap tabular-nums">{soles(a.precio)}</td>
                <td className="tabular-nums">
                  {a.stock}{" "}
                  {a.stock === 0 ? (
                    <Etiqueta tono="error">Agotado</Etiqueta>
                  ) : (
                    a.stock <= a.stockMinimo && <Etiqueta tono="alerta">Por agotarse</Etiqueta>
                  )}
                </td>
              </tr>
            ))}
          </Tabla>
          <Paginacion
            {...{ pagina, paginas, total }}
            nombre={["artículo", "artículos"]}
            anterior="Anterior"
            siguiente="Siguiente"
            irA={enlace}
          />
        </>
      )}
    </>
  );
}

import Link from "next/link";
import { Paginacion } from "@/componentes/paginacion";
import { Boton, claseBoton, Seleccion, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { ESTADOS_COMPRA, type Compra } from "@/lib/compras";
import type { Proveedor } from "@/lib/lunas";
import { exigirPermiso } from "@/lib/usuario";
import { TablaCompras } from "./tabla-compras";

export default async function Compras({ searchParams }: PageProps<"/compras">) {
  const parametros = await searchParams;
  await exigirPermiso("compras");
  const proveedores = await api<Proveedor[]>("/proveedores");
  const estado =
    typeof parametros.estado === "string" && parametros.estado in ESTADOS_COMPRA
      ? parametros.estado
      : "";
  const proveedorId = proveedores.find((p) => p.id === parametros.proveedorId)?.id ?? "";
  const pagina = Math.max(1, Math.trunc(Number(parametros.pagina)) || 1);
  const consulta = (n: number) =>
    new URLSearchParams({
      ...(estado && { estado }),
      ...(proveedorId && { proveedorId }),
      pagina: String(n),
    }).toString();
  const { registros, total, paginas } = await api<{
    registros: Compra[];
    total: number;
    paginas: number;
  }>(`/compras?${consulta(pagina)}`);
  return (
    <>
      <Titulo
        accion={
          <Link href="/compras/nueva" className={claseBoton()}>
            Nueva orden
          </Link>
        }
      >
        Órdenes de compra
      </Titulo>
      <form className="mb-6 grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]">
        <Seleccion
          etiqueta="Estado"
          name="estado"
          vacio="Todos"
          opciones={Object.entries(ESTADOS_COMPRA).map(([valor, e]) => [valor, e.nombre])}
          defaultValue={estado}
        />
        <Seleccion
          etiqueta="Proveedor"
          name="proveedorId"
          vacio="Todos"
          opciones={proveedores.map((p) => [p.id, p.razonSocial])}
          defaultValue={proveedorId}
        />
        <Boton type="submit" variante="secundario">
          Filtrar
        </Boton>
      </form>
      {registros.length === 0 ? (
        <p className="text-tenue">
          {estado || proveedorId
            ? "No hay órdenes con estos filtros."
            : "Todavía no hay órdenes de compra."}
        </p>
      ) : (
        <>
          <TablaCompras compras={registros} />
          <Paginacion
            {...{ pagina, paginas, total }}
            nombre={["orden", "órdenes"]}
            irA={(n) => `/compras?${consulta(n)}`}
          />
        </>
      )}
    </>
  );
}

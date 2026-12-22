import Link from "next/link";
import { redirect } from "next/navigation";
import { Buscador, claseEnlace, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import {
  nombreArticulo,
  TIPOS_ARTICULO,
  type ArticuloCompra,
  type CompraDetalle,
} from "@/lib/compras";
import { leerBusqueda, noEncontrado } from "@/lib/paginas";
import { exigirPermiso } from "@/lib/usuario";
import { ponerArticulos } from "../../acciones";
import { FormularioArticulos } from "./formulario-articulos";

type Encontrado = ArticuloCompra & { stock: number; costoPromedio: string };

export default async function ArticulosDeCompra({
  params,
  searchParams,
}: PageProps<"/compras/[id]/articulos">) {
  const [{ id }, { texto }] = await Promise.all([params, leerBusqueda(searchParams)]);
  await exigirPermiso("compras", "gestionar");
  const [compra, encontrados] = await Promise.all([
    api<CompraDetalle>(`/compras/${encodeURIComponent(id)}`).catch(noEncontrado),
    api<Encontrado[]>(`/compras/articulos?${new URLSearchParams({ buscar: texto })}`),
  ]);
  if (compra.estado !== "BORRADOR") redirect(`/compras/${compra.id}`);

  const pedidos = compra.lineas.flatMap(({ articulo, cantidad, costoUnitario }) =>
    articulo ? { articulo, cantidad, costoUnitario } : [],
  );
  const base = (a: ArticuloCompra) => ({
    id: a.id,
    nombre: nombreArticulo(a),
    detalle: `${TIPOS_ARTICULO[a.tipo]} · ${a.codigoBarras}`,
  });
  const filas = [
    ...encontrados.map((a) => {
      const pedido = pedidos.find((p) => p.articulo.id === a.id);
      return {
        ...base(a),
        stock: a.stock,
        cantidad: pedido ? String(pedido.cantidad) : "",
        costo: Number(pedido?.costoUnitario ?? a.costoPromedio).toFixed(2),
      };
    }),
    // Sin búsqueda se ve también lo que ya está en la orden.
    ...(texto
      ? []
      : pedidos
          .filter((p) => !encontrados.some((a) => a.id === p.articulo.id))
          .map((p) => ({
            ...base(p.articulo),
            cantidad: String(p.cantidad),
            costo: Number(p.costoUnitario).toFixed(2),
          }))),
  ];

  return (
    <>
      <Titulo>Monturas y accesorios para la orden N.º {compra.numero}</Titulo>
      <p className="-mt-4 mb-6">
        <Link href={`/compras/${compra.id}`} className={claseEnlace}>
          Volver a la orden de {compra.proveedor.razonSocial}
        </Link>
      </p>
      <Buscador etiqueta="Marca, modelo, color o código" valor={texto} />
      {filas.length === 0 ? (
        <p className="text-tenue">
          {texto
            ? `Ningún artículo coincide con «${texto}».`
            : "Ningún artículo está en su stock mínimo. Busca lo que quieras pedir."}
        </p>
      ) : (
        <>
          <p className="mb-4">
            {texto
              ? "Escribe cuántas unidades pedir. Con 0 lo quitas de la orden."
              : "Estos son los que ya pediste y los que están en su stock mínimo. Busca para agregar otros."}
          </p>
          <FormularioArticulos
            key={texto}
            accion={ponerArticulos.bind(null, compra.id)}
            filas={filas}
          />
        </>
      )}
    </>
  );
}

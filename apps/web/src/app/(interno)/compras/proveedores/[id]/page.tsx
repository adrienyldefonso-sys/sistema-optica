import Link from "next/link";
import { claseEnlace, Panel, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import type { Compra } from "@/lib/compras";
import type { Proveedor } from "@/lib/lunas";
import { noEncontrado } from "@/lib/paginas";
import { exigirPermiso } from "@/lib/usuario";
import { editarProveedor } from "../../acciones";
import { TablaCompras } from "../../tabla-compras";
import { FormularioProveedor } from "../formulario-proveedor";

export default async function VerProveedor({ params }: PageProps<"/compras/proveedores/[id]">) {
  const { id } = await params;
  await exigirPermiso("compras", "gestionar");
  const proveedor = await api<Proveedor>(`/proveedores/${encodeURIComponent(id)}`).catch(
    noEncontrado,
  );
  const { registros, total } = await api<{ registros: Compra[]; total: number }>(
    `/compras?proveedorId=${proveedor.id}`,
  );
  return (
    <>
      <Titulo>{proveedor.razonSocial}</Titulo>
      <div className="mb-8 max-w-md">
        <Panel>
          <FormularioProveedor
            accion={editarProveedor.bind(null, proveedor.id)}
            proveedor={proveedor}
          />
        </Panel>
      </div>
      <h2 className="mb-3 text-lg font-semibold">Compras a este proveedor</h2>
      {registros.length === 0 ? (
        <p className="text-tenue">Todavía no hay ninguna.</p>
      ) : (
        <TablaCompras compras={registros} />
      )}
      {total > registros.length && (
        <p className="mt-4">
          <Link href={`/compras?proveedorId=${proveedor.id}`} className={claseEnlace}>
            Ver las {total}
          </Link>
        </p>
      )}
    </>
  );
}

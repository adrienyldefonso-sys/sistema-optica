import { Panel, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { nombreArticulo, type ArticuloDetalle } from "@/lib/articulos";
import { noEncontrado } from "@/lib/paginas";
import { exigirPermiso } from "@/lib/usuario";
import { FormularioArticulo } from "../../formulario-articulo";

export default async function EditarArticulo({
  params,
}: PageProps<"/inventario/articulos/[id]/editar">) {
  const { id } = await params;
  await exigirPermiso("inventario", "gestionar");
  const articulo = await api<ArticuloDetalle>(`/articulos/${encodeURIComponent(id)}`).catch(
    noEncontrado,
  );
  return (
    <div className="max-w-2xl">
      <Titulo>Editar {nombreArticulo(articulo)}</Titulo>
      <Panel>
        <FormularioArticulo articulo={articulo} />
      </Panel>
    </div>
  );
}

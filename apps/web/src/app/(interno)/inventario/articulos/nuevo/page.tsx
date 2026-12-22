import { Panel, Titulo } from "@/componentes/ui";
import { exigirPermiso } from "@/lib/usuario";
import { FormularioArticulo } from "../formulario-articulo";

export default async function NuevoArticulo() {
  await exigirPermiso("inventario", "gestionar");
  return (
    <div className="max-w-2xl">
      <Titulo>Nuevo artículo</Titulo>
      <Panel>
        <FormularioArticulo />
      </Panel>
    </div>
  );
}

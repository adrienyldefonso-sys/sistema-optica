import { Panel, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import type { Calidad } from "@/lib/lunas";
import { exigirPermiso } from "@/lib/usuario";
import { crearCalidad, editarCalidad } from "../acciones";
import { FormularioCalidad } from "./formulario-calidad";

export default async function Calidades() {
  await exigirPermiso("inventario", "gestionar");
  const calidades = await api<Calidad[]>("/inventario/calidades");
  return (
    <>
      <Titulo>Calidades de luna</Titulo>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {calidades.map((calidad) => (
          <Panel key={calidad.id} titulo={calidad.nombre}>
            <FormularioCalidad accion={editarCalidad.bind(null, calidad.id)} calidad={calidad} />
          </Panel>
        ))}
        <Panel titulo="Nueva calidad">
          <FormularioCalidad accion={crearCalidad} />
        </Panel>
      </div>
    </>
  );
}

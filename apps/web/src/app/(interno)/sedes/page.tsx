import { Panel, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import type { Sede } from "@/lib/tipos";
import { exigirPermiso } from "@/lib/usuario";
import { crearSede, editarSede } from "./acciones";
import { FormularioSede } from "./formulario-sede";

export default async function Sedes() {
  await exigirPermiso("sedes", "gestionar");
  const sedes = await api<Sede[]>("/sedes");
  return (
    <>
      <Titulo>Sedes</Titulo>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {sedes.map((sede) => (
          <Panel key={sede.id} titulo={sede.nombre}>
            <FormularioSede accion={editarSede.bind(null, sede.id)} sede={sede} />
          </Panel>
        ))}
        <Panel titulo="Nueva sede">
          <FormularioSede accion={crearSede} />
        </Panel>
      </div>
    </>
  );
}

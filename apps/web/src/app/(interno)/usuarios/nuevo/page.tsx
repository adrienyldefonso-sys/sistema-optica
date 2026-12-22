import { Panel, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import type { Sede } from "@/lib/tipos";
import { exigirPermiso } from "@/lib/usuario";
import { crearUsuario } from "../acciones";
import { FormularioUsuario } from "../campos-usuario";

export default async function NuevoUsuario() {
  await exigirPermiso("usuarios", "gestionar");
  const sedes = await api<Sede[]>("/sedes");
  return (
    <div className="max-w-md">
      <Titulo>Nuevo usuario</Titulo>
      <Panel>
        <FormularioUsuario accion={crearUsuario} sedes={sedes} />
      </Panel>
    </div>
  );
}

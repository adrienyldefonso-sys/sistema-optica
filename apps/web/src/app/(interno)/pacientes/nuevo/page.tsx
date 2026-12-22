import { Panel, Titulo } from "@/componentes/ui";
import { exigirPermiso } from "@/lib/usuario";
import { FormularioPaciente } from "../formulario-paciente";

export default async function NuevoPaciente() {
  await exigirPermiso("pacientes", "gestionar");
  return (
    <div className="max-w-2xl">
      <Titulo>Nuevo paciente</Titulo>
      <Panel>
        <FormularioPaciente />
      </Panel>
    </div>
  );
}

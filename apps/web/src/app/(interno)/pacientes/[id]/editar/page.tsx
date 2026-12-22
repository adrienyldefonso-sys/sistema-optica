import { Panel, Titulo } from "@/componentes/ui";
import { exigirPermiso } from "@/lib/usuario";
import { FormularioPaciente } from "../../formulario-paciente";
import { obtenerPaciente } from "../../datos";

export default async function EditarPaciente({ params }: PageProps<"/pacientes/[id]/editar">) {
  const { id } = await params;
  await exigirPermiso("pacientes", "gestionar");
  const paciente = await obtenerPaciente(id);
  return (
    <div className="max-w-2xl">
      <Titulo>Editar paciente</Titulo>
      <Panel>
        <FormularioPaciente paciente={paciente} />
      </Panel>
    </div>
  );
}

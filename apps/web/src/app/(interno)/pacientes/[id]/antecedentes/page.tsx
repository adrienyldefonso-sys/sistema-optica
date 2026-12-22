import { Panel, Titulo } from "@/componentes/ui";
import { nombreCompleto } from "@/lib/clinica";
import { exigirPermiso } from "@/lib/usuario";
import { obtenerPaciente } from "../../datos";
import { FormularioAntecedentes } from "./formulario";

export default async function Antecedentes({
  params,
}: PageProps<"/pacientes/[id]/antecedentes">) {
  const { id } = await params;
  await exigirPermiso("clinica", "gestionar");
  const paciente = await obtenerPaciente(id);
  return (
    <div className="max-w-2xl">
      <Titulo>Antecedentes de {nombreCompleto(paciente)}</Titulo>
      <Panel>
        <FormularioAntecedentes paciente={paciente} />
      </Panel>
    </div>
  );
}

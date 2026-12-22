import { Panel, Titulo } from "@/componentes/ui";
import { nombreCompleto } from "@/lib/clinica";
import { exigirPermiso } from "@/lib/usuario";
import { obtenerPaciente } from "../../../datos";
import { FormularioConsulta } from "../formulario-consulta";

export default async function NuevaConsulta({
  params,
}: PageProps<"/pacientes/[id]/consultas/nueva">) {
  const { id } = await params;
  await exigirPermiso("clinica", "gestionar");
  const paciente = await obtenerPaciente(id);
  return (
    <div className="max-w-3xl">
      <Titulo>Consulta de {nombreCompleto(paciente)}</Titulo>
      <Panel>
        <FormularioConsulta pacienteId={paciente.id} />
      </Panel>
    </div>
  );
}

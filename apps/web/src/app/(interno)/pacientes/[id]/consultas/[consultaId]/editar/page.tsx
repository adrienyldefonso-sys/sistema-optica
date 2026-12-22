import { notFound } from "next/navigation";
import { Panel, Titulo } from "@/componentes/ui";
import { exigirPermiso } from "@/lib/usuario";
import { obtenerConsulta } from "../../../../datos";
import { FormularioConsulta } from "../../formulario-consulta";

export default async function EditarConsulta({
  params,
}: PageProps<"/pacientes/[id]/consultas/[consultaId]/editar">) {
  const { id, consultaId } = await params;
  await exigirPermiso("clinica", "gestionar");
  const consulta = await obtenerConsulta(consultaId);
  if (consulta.paciente.id !== id) notFound();
  return (
    <div className="max-w-3xl">
      <Titulo>Corregir consulta</Titulo>
      <Panel>
        <FormularioConsulta pacienteId={id} consulta={consulta} />
      </Panel>
    </div>
  );
}

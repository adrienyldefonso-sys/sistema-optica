import { Panel, Titulo } from "@/componentes/ui";
import { nombreCompleto } from "@/lib/clinica";
import { hoy } from "@/lib/fechas";
import { exigirPermiso } from "@/lib/usuario";
import { FormularioReceta } from "../../../../recetas/formulario-receta";
import { obtenerPaciente } from "../../../datos";

export default async function NuevaReceta({
  params,
  searchParams,
}: PageProps<"/pacientes/[id]/recetas/nueva">) {
  const [{ id }, { consulta }] = await Promise.all([params, searchParams]);
  await exigirPermiso("clinica", "gestionar");
  const paciente = await obtenerPaciente(id);
  return (
    <div className="max-w-4xl">
      <Titulo>Receta de {nombreCompleto(paciente)}</Titulo>
      <Panel>
        <FormularioReceta
          destino={{
            pacienteId: paciente.id,
            consultaId: typeof consulta === "string" ? consulta : undefined,
          }}
          hoy={hoy()}
        />
      </Panel>
    </div>
  );
}

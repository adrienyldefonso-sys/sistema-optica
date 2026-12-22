import { Panel, Titulo } from "@/componentes/ui";
import { nombreCompleto } from "@/lib/clinica";
import { hoy } from "@/lib/fechas";
import { exigirPermiso } from "@/lib/usuario";
import { obtenerReceta } from "../../../pacientes/datos";
import { FormularioReceta } from "../../formulario-receta";

export default async function EditarReceta({ params }: PageProps<"/recetas/[id]/editar">) {
  const { id } = await params;
  await exigirPermiso("clinica", "gestionar");
  const receta = await obtenerReceta(id);
  return (
    <div className="max-w-4xl">
      <Titulo>Corregir receta de {nombreCompleto(receta.paciente)}</Titulo>
      <Panel>
        <FormularioReceta
          destino={{ pacienteId: receta.paciente.id, recetaId: id }}
          hoy={hoy()}
          receta={receta}
        />
      </Panel>
    </div>
  );
}

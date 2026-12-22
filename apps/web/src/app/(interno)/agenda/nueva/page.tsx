import { Panel, Titulo } from "@/componentes/ui";
import type { AgendaDelDia } from "@/lib/agenda";
import { api } from "@/lib/api";
import { nombreCompleto } from "@/lib/clinica";
import { hoy } from "@/lib/fechas";
import { exigirPermiso } from "@/lib/usuario";
import { obtenerPaciente } from "../../pacientes/datos";
import { guardarCita } from "../acciones";
import { FormularioCita } from "../formulario-cita";

export default async function NuevaCita({ searchParams }: PageProps<"/agenda/nueva">) {
  const parametros = await searchParams;
  const usuario = await exigirPermiso("agenda", "gestionar");
  const texto = (campo: string) => {
    const valor = parametros[campo];
    return typeof valor === "string" && valor ? valor : undefined;
  };
  const pacienteId = texto("paciente");
  const [paciente, { optometristas, duracion }] = await Promise.all([
    pacienteId ? obtenerPaciente(pacienteId) : null,
    api<AgendaDelDia>("/agenda"),
  ]);
  return (
    <div className="max-w-2xl">
      <Titulo>Nueva cita</Titulo>
      <Panel>
        {optometristas.length === 0 ? (
          <p className="text-tenue">No hay optometristas activos en esta sede.</p>
        ) : (
          <FormularioCita
            accion={guardarCita.bind(null, { pacienteId: paciente?.id ?? null })}
            optometristas={optometristas}
            enviar="Guardar cita"
            inicial={{
              optometristaId:
                texto("optometrista") ??
                (usuario.rol === "OPTOMETRISTA" ? usuario.id : optometristas[0].id),
              dia: texto("dia") ?? hoy(),
              hora: texto("hora"),
              duracion,
              nombre: paciente ? nombreCompleto(paciente) : undefined,
              // Si es menor, se llama a su apoderado.
              telefono: paciente?.telefono ?? paciente?.apoderado?.telefono ?? undefined,
              email: paciente?.email,
            }}
          />
        )}
      </Panel>
    </div>
  );
}

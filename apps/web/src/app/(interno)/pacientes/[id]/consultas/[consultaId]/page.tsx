import Link from "next/link";
import { notFound } from "next/navigation";
import { claseBoton, claseEnlace, Panel, Tabla, Titulo } from "@/componentes/ui";
import { nombreCompleto, resumenOjo } from "@/lib/clinica";
import { fechaHora } from "@/lib/fechas";
import { exigirPermiso, puede } from "@/lib/usuario";
import { obtenerConsulta } from "../../../datos";

export default async function VerConsulta({
  params,
}: PageProps<"/pacientes/[id]/consultas/[consultaId]">) {
  const { id, consultaId } = await params;
  const usuario = await exigirPermiso("clinica");
  const consulta = await obtenerConsulta(consultaId);
  if (consulta.paciente.id !== id) notFound();
  const { agudezaVisual, receta } = consulta;
  const editable = puede(usuario, "clinica", "gestionar");
  return (
    <div className="max-w-3xl">
      <Titulo
        accion={
          editable && (
            <div className="flex flex-wrap gap-3">
              <Link
                href={`/pacientes/${id}/consultas/${consultaId}/editar`}
                className={claseBoton("secundario")}
              >
                Corregir
              </Link>
              {!receta && (
                <Link
                  href={`/pacientes/${id}/recetas/nueva?consulta=${consultaId}`}
                  className={claseBoton()}
                >
                  Crear receta
                </Link>
              )}
            </div>
          )
        }
      >
        Consulta
      </Titulo>
      <p className="mb-6 text-tenue">
        <Link href={`/pacientes/${id}`} className={claseEnlace}>
          {nombreCompleto(consulta.paciente)}
        </Link>
        , {fechaHora(consulta.fecha)}, atendió {consulta.optometrista.nombre}
      </p>
      <div className="flex flex-col gap-6">
        <Panel titulo="Motivo">
          <Texto>{consulta.motivo}</Texto>
        </Panel>
        {agudezaVisual && (
          <section>
            <h2 className="mb-3 text-lg font-semibold">Agudeza visual</h2>
            <Tabla columnas={["Ojo", "Sin corrección", "Con corrección"]}>
              {(["od", "oi"] as const).map((ojo) => (
                <tr key={ojo}>
                  <td>{ojo === "od" ? "Derecho (OD)" : "Izquierdo (OI)"}</td>
                  <td>{agudezaVisual[ojo].sinCorreccion ?? "—"}</td>
                  <td>{agudezaVisual[ojo].conCorreccion ?? "—"}</td>
                </tr>
              ))}
            </Tabla>
          </section>
        )}
        <Panel titulo="Examen">
          <Texto>{consulta.examen}</Texto>
        </Panel>
        <Panel titulo="Diagnóstico">
          <Texto>{consulta.diagnostico}</Texto>
        </Panel>
        {receta && (
          <Panel titulo="Receta">
            <p className="tabular-nums">OD {resumenOjo(receta, "od")}</p>
            <p className="mb-3 tabular-nums">OI {resumenOjo(receta, "oi")}</p>
            <Link href={`/recetas/${receta.id}`} className={claseEnlace}>
              Ver receta completa
            </Link>
          </Panel>
        )}
      </div>
    </div>
  );
}

function Texto({ children }: { children: string | null }) {
  if (!children) return <p className="text-tenue">No se registró.</p>;
  return <p className="break-words whitespace-pre-wrap">{children}</p>;
}

import Link from "next/link";
import { claseBoton, claseEnlace, Tabla, Titulo } from "@/componentes/ui";
import { dioptrias, nombreCompleto, type RecetaEnHistorial } from "@/lib/clinica";
import { fechaDia } from "@/lib/fechas";
import { exigirPermiso } from "@/lib/usuario";
import { obtenerHistorial, obtenerPaciente } from "../../datos";

export default async function Evolucion({ params }: PageProps<"/pacientes/[id]/evolucion">) {
  const { id } = await params;
  await exigirPermiso("clinica");
  const [paciente, { recetas }] = await Promise.all([obtenerPaciente(id), obtenerHistorial(id)]);
  return (
    <>
      <Titulo
        accion={
          <Link href={`/pacientes/${id}`} className={claseBoton("secundario")}>
            Volver a la ficha
          </Link>
        }
      >
        Evolución de {nombreCompleto(paciente)}
      </Titulo>
      {recetas.length === 0 ? (
        <p className="text-tenue">Todavía no tiene recetas.</p>
      ) : (
        <>
          <p className="mb-4 text-tenue">
            Debajo de cada valor, cuánto cambió respecto de la receta anterior.
          </p>
          <div className="flex flex-col gap-6">
            <Ojo nombre="Ojo derecho (OD)" ojo="od" recetas={recetas} />
            <Ojo nombre="Ojo izquierdo (OI)" ojo="oi" recetas={recetas} />
          </div>
        </>
      )}
    </>
  );
}

function Ojo({
  nombre,
  ojo,
  recetas,
}: {
  nombre: string;
  ojo: "od" | "oi";
  recetas: RecetaEnHistorial[];
}) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">{nombre}</h2>
      <Tabla columnas={["Fecha", "Esfera", "Cilindro", "Eje", "Adición", "Agudeza visual"]}>
        {recetas.map((receta, i) => {
          // Vienen de la más nueva a la más antigua.
          const anterior = recetas[i + 1];
          const eje = receta[`${ojo}Eje`];
          return (
            <tr key={receta.id} className="tabular-nums">
              <td className="whitespace-nowrap">
                <Link href={`/recetas/${receta.id}`} className={claseEnlace}>
                  {fechaDia(receta.fecha)}
                </Link>
                {receta.externa && <span className="block text-sm text-tenue">Externa</span>}
              </td>
              {(["Esfera", "Cilindro", "Adicion"] as const).map((campo) => {
                const celda = (
                  <Medida
                    key={campo}
                    valor={receta[`${ojo}${campo}`]}
                    anterior={anterior?.[`${ojo}${campo}`]}
                  />
                );
                return campo === "Adicion"
                  ? [<td key="eje">{eje === null ? "—" : `${eje}°`}</td>, celda]
                  : celda;
              })}
              <td>{receta[`${ojo}Agudeza`] ?? "—"}</td>
            </tr>
          );
        })}
      </Tabla>
    </section>
  );
}

function Medida({ valor, anterior }: { valor: string | null; anterior?: string | null }) {
  const comparable = valor !== null && anterior !== undefined && anterior !== null;
  const cambio = comparable ? Number(valor) - Number(anterior) : null;
  return (
    <td>
      {dioptrias(valor)}
      {cambio !== null && (
        <span className="block text-sm text-tenue">
          {cambio === 0 ? "igual" : dioptrias(cambio)}
        </span>
      )}
    </td>
  );
}

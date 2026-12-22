import Link from "next/link";
import { EnviarPdf } from "@/componentes/enviar-pdf";
import {
  claseBoton,
  claseEnlace,
  Etiqueta,
  Panel,
  Tabla,
  Titulo,
} from "@/componentes/ui";
import { BASES, dioptrias, nombreCompleto, TIPOS_VISION } from "@/lib/clinica";
import { fechaDia, hoy } from "@/lib/fechas";
import { exigirPermiso, puede } from "@/lib/usuario";
import { obtenerReceta } from "../../pacientes/datos";

const mm = (valor: string | null) => (valor === null ? "—" : `${Number(valor)} mm`);

export default async function VerReceta({ params }: PageProps<"/recetas/[id]">) {
  const { id } = await params;
  const usuario = await exigirPermiso("clinica");
  const receta = await obtenerReceta(id);
  const { paciente } = receta;
  const datos = [
    ["Tipo de visión", TIPOS_VISION[receta.tipoVision]],
    ["DIP de lejos", mm(receta.dipLejos)],
    ["DIP de cerca", mm(receta.dipCerca)],
    ["Altura de montaje", mm(receta.alturaMontaje)],
  ];
  const editable = puede(usuario, "clinica", "gestionar") && receta._count.ordenes === 0;
  // La orden de trabajo se crea al confirmar la venta.
  const vende = puede(usuario, "ventas", "gestionar");
  return (
    <div className="max-w-4xl">
      <Titulo
        accion={
          <div className="flex flex-wrap gap-3">
            {editable && (
              <Link href={`/recetas/${id}/editar`} className={claseBoton("secundario")}>
                Corregir
              </Link>
            )}
            <EnviarPdf
              ruta={`/recetas/${id}/pdf`}
              nombre={`receta-${paciente.numeroDocumento}-${receta.fecha.slice(0, 10)}.pdf`}
            />
            <a
              href={`/recetas/${id}/pdf`}
              target="_blank"
              className={claseBoton(vende ? "secundario" : "primario")}
            >
              Imprimir
            </a>
            {vende && (
              <Link href={`/ventas/nueva?recetaId=${id}`} className={claseBoton()}>
                Cotizar o vender
              </Link>
            )}
          </div>
        }
      >
        Receta
      </Titulo>
      <p className="mb-6 text-tenue">
        <Link href={`/pacientes/${paciente.id}`} className={claseEnlace}>
          {nombreCompleto(paciente)}
        </Link>
        , {fechaDia(receta.fecha)},{" "}
        {receta.externa
          ? `emitida por ${receta.especialistaExterno} y registrada por ${receta.optometrista.nombre}`
          : receta.optometrista.nombre}
      </p>
      <div className="flex flex-col gap-6">
        <Tabla
          columnas={["Ojo", "Esfera", "Cilindro", "Eje", "Adición", "Prisma", "Agudeza visual"]}
        >
          {(["od", "oi"] as const).map((ojo) => {
            const eje = receta[`${ojo}Eje`];
            const base = receta[`${ojo}Base`];
            return (
              <tr key={ojo} className="tabular-nums">
                <td className="whitespace-nowrap">
                  {ojo === "od" ? "Derecho (OD)" : "Izquierdo (OI)"}
                </td>
                <td>{dioptrias(receta[`${ojo}Esfera`])}</td>
                <td>{dioptrias(receta[`${ojo}Cilindro`])}</td>
                <td>{eje === null ? "—" : `${eje}°`}</td>
                <td>{dioptrias(receta[`${ojo}Adicion`])}</td>
                <td>
                  {base
                    ? `${Number(receta[`${ojo}Prisma`])} base ${BASES[base].toLowerCase()}`
                    : "—"}
                </td>
                <td>{receta[`${ojo}Agudeza`] ?? "—"}</td>
              </tr>
            );
          })}
        </Tabla>
        <Panel>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {datos.map(([nombre, valor]) => (
              <div key={nombre}>
                <dt className="text-sm text-tenue">{nombre}</dt>
                <dd>{valor}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 flex flex-wrap items-center gap-2">
            Control sugerido antes del {fechaDia(receta.vence)}
            {receta.vence.slice(0, 10) < hoy() && <Etiqueta tono="error">Vencida</Etiqueta>}
          </p>
          {receta.observaciones && (
            <p className="mt-4 break-words">
              <span className="block text-sm text-tenue">Observaciones</span>
              {receta.observaciones}
            </p>
          )}
        </Panel>
        {receta.consultaId && (
          <p>
            <Link
              href={`/pacientes/${paciente.id}/consultas/${receta.consultaId}`}
              className={claseEnlace}
            >
              Ver la consulta
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}

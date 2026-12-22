import { Formulario } from "@/componentes/formulario";
import { claseEnlace, Panel } from "@/componentes/ui";
import { type Archivo, CATEGORIAS_ARCHIVO } from "@/lib/clinica";
import { diaDe, fechaDia } from "@/lib/fechas";
import { borrarArchivo } from "../acciones";
import { SubirArchivo } from "./subir-archivo";

export function Archivos({
  pacienteId,
  archivos,
  esClinico,
  puedeSubir,
}: {
  pacienteId: string;
  archivos: Archivo[];
  esClinico: boolean;
  puedeSubir: boolean;
}) {
  return (
    <Panel titulo="Archivos">
      {archivos.length === 0 && <p className="text-tenue">No hay archivos adjuntos.</p>}
      <ul className="flex flex-col divide-y divide-linea">
        {archivos.map((archivo) => (
          <li key={archivo.id} className="py-3 first:pt-0">
            <a
              href={`/archivos/${archivo.id}`}
              target="_blank"
              className={`${claseEnlace} break-all`}
            >
              {archivo.nombre}
            </a>
            <p className="text-sm text-tenue">
              {CATEGORIAS_ARCHIVO[archivo.categoria]}, {fechaDia(diaDe(archivo.subidoEn))},{" "}
              {archivo.subidoPor.nombre}
            </p>
            {esClinico && (
              <details className="mt-1 text-sm">
                <summary className="cursor-pointer text-tenue">Borrar</summary>
                <p className="my-2">Se borrará para siempre.</p>
                <Formulario
                  accion={borrarArchivo.bind(null, archivo.id)}
                  enviar="Sí, borrar"
                  variante="secundario"
                />
              </details>
            )}
          </li>
        ))}
      </ul>
      {puedeSubir && (
        <details className="mt-4">
          <summary className="min-h-11 cursor-pointer content-center font-medium text-marca">
            {esClinico ? "Adjuntar archivo" : "Adjuntar consentimiento firmado"}
          </summary>
          <div className="mt-3">
            <SubirArchivo pacienteId={pacienteId} esClinico={esClinico} />
          </div>
        </details>
      )}
    </Panel>
  );
}

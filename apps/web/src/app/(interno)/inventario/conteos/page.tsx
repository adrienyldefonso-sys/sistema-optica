import Link from "next/link";
import { Formulario } from "@/componentes/formulario";
import { Etiqueta, Panel, Tabla, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { fechaHora } from "@/lib/fechas";
import { ESTADOS_CONTEO, TIPOS_VISION, type Conteo } from "@/lib/lunas";
import { exigirPermiso } from "@/lib/usuario";
import { abrirConteo } from "../acciones";
import { CamposLuna, leerSeleccion } from "../seleccion";

export default async function Conteos() {
  await exigirPermiso("inventario", "gestionar");
  const [conteos, { calidades }] = await Promise.all([
    api<(Conteo & { _count: { lineas: number } })[]>("/inventario/conteos"),
    leerSeleccion({}),
  ]);
  return (
    <>
      <Titulo>Conteo físico</Titulo>
      <div className="mb-6 max-w-md">
        <Panel titulo="Nuevo conteo">
          <Formulario accion={abrirConteo} enviar="Empezar a contar">
            <CamposLuna calidades={calidades} />
          </Formulario>
        </Panel>
      </div>
      {conteos.length > 0 && (
        <Tabla columnas={["Fecha", "Calidad", "Medidas contadas", "Contó", "Cerró", "Estado"]}>
          {conteos.map((conteo) => (
            <tr key={conteo.id}>
              <td className="whitespace-nowrap">
                <Link
                  href={`/inventario/conteos/${conteo.id}`}
                  className="font-medium text-marca underline underline-offset-4"
                >
                  {fechaHora(conteo.creadoEn)}
                </Link>
              </td>
              <td>
                {conteo.calidad.nombre} · {TIPOS_VISION[conteo.tipoVision]}
              </td>
              <td className="tabular-nums">{conteo._count.lineas}</td>
              <td>{conteo.creadoPor.nombre}</td>
              <td>{conteo.cerradoPor?.nombre}</td>
              <td>
                <Etiqueta tono={conteo.estado === "ABIERTO" ? "alerta" : "neutro"}>
                  {ESTADOS_CONTEO[conteo.estado]}
                </Etiqueta>
              </td>
            </tr>
          ))}
        </Tabla>
      )}
    </>
  );
}

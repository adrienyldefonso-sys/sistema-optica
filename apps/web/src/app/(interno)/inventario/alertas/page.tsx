import Link from "next/link";
import { Etiqueta, Panel, Tabla, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { textoMedida, TIPOS_VISION, type LunaStock, type TipoVision } from "@/lib/lunas";
import { exigirPermiso, puede } from "@/lib/usuario";
import { fijarMinimos } from "../acciones";
import { leerSeleccion } from "../seleccion";
import { FormularioMinimos } from "./formulario-minimos";

type Alerta = LunaStock & { tipoVision: TipoVision; calidad: { nombre: string } };

export default async function Alertas() {
  const usuario = await exigirPermiso("inventario");
  const [alertas, { calidades }] = await Promise.all([
    api<Alerta[]>("/inventario/alertas"),
    leerSeleccion({}, { soloActivas: true }),
  ]);
  return (
    <>
      <Titulo>Lunas por reponer</Titulo>
      {alertas.length === 0 ? (
        <p className="text-tenue">
          Ninguna luna ha llegado a su stock mínimo. Solo avisan las medidas que tienen un mínimo
          definido.
        </p>
      ) : (
        <Tabla columnas={["Luna", "Calidad", "Stock", "Mínimo", "Estado"]}>
          {alertas.map((luna) => (
            <tr key={luna.id}>
              <td className="whitespace-nowrap">
                <Link
                  href={`/inventario/lunas/${luna.id}`}
                  prefetch={false}
                  className="font-medium text-marca underline underline-offset-4"
                >
                  {textoMedida(luna)}
                </Link>
              </td>
              <td>
                {luna.calidad.nombre} · {TIPOS_VISION[luna.tipoVision]}
              </td>
              <td className="tabular-nums">{luna.stockActual}</td>
              <td className="tabular-nums">{luna.stockMinimo}</td>
              <td>
                {luna.stockActual === 0 ? (
                  <Etiqueta tono="error">Agotada</Etiqueta>
                ) : (
                  <Etiqueta tono="alerta">Por agotarse</Etiqueta>
                )}
              </td>
            </tr>
          ))}
        </Tabla>
      )}
      {puede(usuario, "inventario", "gestionar") && calidades.length > 0 && (
        <div className="mt-6 max-w-2xl">
          <Panel titulo="Definir mínimos por rango">
            <FormularioMinimos accion={fijarMinimos} calidades={calidades} />
          </Panel>
        </div>
      )}
    </>
  );
}

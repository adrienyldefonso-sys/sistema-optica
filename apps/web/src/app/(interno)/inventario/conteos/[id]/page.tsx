import { notFound } from "next/navigation";
import { Formulario } from "@/componentes/formulario";
import { Aviso, Panel, Tabla, Titulo } from "@/componentes/ui";
import { api, ApiError } from "@/lib/api";
import { fechaHora } from "@/lib/fechas";
import { claveMedida, ejes, textoMedida, TIPOS_VISION, type ConteoDetalle } from "@/lib/lunas";
import { exigirPermiso } from "@/lib/usuario";
import { anularConteo, aplicarConteo, guardarConteo } from "../../acciones";
import { FormularioConteo } from "./formulario-conteo";

export default async function DetalleConteo({
  params,
}: PageProps<"/inventario/conteos/[id]">) {
  const { id } = await params;
  await exigirPermiso("inventario", "gestionar");
  const conteo = await api<ConteoDetalle>(
    `/inventario/conteos/${encodeURIComponent(id)}`,
  ).catch((error: unknown): never => {
    if (error instanceof ApiError && [400, 404].includes(error.status)) notFound();
    throw error;
  });
  const { lineas, sinContar, calidad, estado } = conteo;
  const diferencias = lineas.filter((l) => l.contado !== l.stockSistema);
  const abierto = estado === "ABIERTO";

  return (
    <>
      <Titulo>
        Conteo de {calidad.nombre}, {TIPOS_VISION[conteo.tipoVision].toLowerCase()}
      </Titulo>
      <p className="-mt-4 mb-6 text-tenue">
        Lo abrió {conteo.creadoPor.nombre}, {fechaHora(conteo.creadoEn)}
      </p>

      {abierto ? (
        <FormularioConteo
          accion={guardarConteo.bind(null, conteo.id)}
          {...ejes(calidad, [...lineas, ...sinContar])}
          contado={Object.fromEntries(
            lineas.map((l) => [`m:${claveMedida(l)}`, String(l.contado)]),
          )}
        />
      ) : (
        <Aviso tipo={estado === "APLICADO" ? "exito" : "error"}>
          {estado === "APLICADO" ? "Autorizado y ajustado" : "Anulado"} por{" "}
          {conteo.cerradoPor?.nombre}
          {conteo.cerradoEn && `, ${fechaHora(conteo.cerradoEn)}`}
        </Aviso>
      )}

      <h2 className="mt-8 mb-3 text-lg font-semibold">Diferencias con el sistema</h2>
      {diferencias.length === 0 ? (
        <p className="text-tenue">
          {lineas.length === 0
            ? "Todavía no se ha guardado ninguna medida."
            : `Las ${lineas.length} medidas contadas cuadran con el sistema.`}
        </p>
      ) : (
        <Tabla columnas={["Luna", "Sistema", "Contado", "Diferencia"]}>
          {diferencias.map((l) => (
            <tr key={l.id} className="tabular-nums">
              <td>{textoMedida(l)}</td>
              <td>{l.stockSistema}</td>
              <td>{l.contado}</td>
              <td className={`font-medium ${l.contado > l.stockSistema ? "text-exito" : "text-error"}`}>
                {l.contado > l.stockSistema && "+"}
                {l.contado - l.stockSistema}
              </td>
            </tr>
          ))}
        </Tabla>
      )}

      {abierto && (
        <>
          {sinContar.length > 0 && (
            <details className="mt-4">
              <summary className="cursor-pointer text-marca">
                {sinContar.length === 1
                  ? "Falta contar 1 medida que tiene stock"
                  : `Falta contar ${sinContar.length} medidas que tienen stock`}
              </summary>
              <p className="mt-2 text-sm text-tenue">
                {sinContar.map(textoMedida).join(" · ")}
              </p>
            </details>
          )}
          <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
            {lineas.length > 0 && (
              <Panel titulo="Autorizar el ajuste">
                <p className="mb-4">
                  Se corregirá el stock de {diferencias.length}{" "}
                  {diferencias.length === 1 ? "medida" : "medidas"} y quedará a tu nombre en el
                  kardex. Las medidas sin contar no cambian. Guarda el conteo antes de autorizar.
                </p>
                <Formulario
                  accion={aplicarConteo.bind(null, conteo.id)}
                  enviar="Autorizar y ajustar"
                />
              </Panel>
            )}
            <Panel titulo="Anular el conteo">
              <p className="mb-4">El stock no cambia y podrás empezar otro.</p>
              <Formulario
                accion={anularConteo.bind(null, conteo.id)}
                enviar="Anular conteo"
                variante="secundario"
              />
            </Panel>
          </div>
        </>
      )}
    </>
  );
}

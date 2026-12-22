import { Aviso, Tabla, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { soles } from "@/lib/lunas";
import type { ReporteMargen } from "@/lib/reportes";
import { exigirPermiso } from "@/lib/usuario";
import { leerPeriodo, SelectorPeriodo } from "../periodo";

export default async function Margen({ searchParams }: PageProps<"/reportes/margen">) {
  const parametros = await searchParams;
  // Va antes de leer la fecha de hoy: Next no la admite hasta que hay una petición.
  await exigirPermiso("reportes");
  const periodo = leerPeriodo(parametros);
  const { calidades } = await api<ReporteMargen>(
    `/reportes/margen?${new URLSearchParams(periodo)}`,
  );
  const sumar = (
    campo: "unidades" | "sinCosto" | "netoConCosto" | "neto" | "costo" | "margen" | "costoPerdidas",
  ) => calidades.reduce((suma, c) => suma + Number(c[campo]), 0);
  const porcentaje = (margen: number, neto: number) =>
    neto > 0 ? `${Math.round((margen / neto) * 100)} %` : "—";
  const sinCosto = sumar("sinCosto");
  return (
    <>
      <Titulo>Margen por calidad de luna</Titulo>
      <SelectorPeriodo ruta="/reportes/margen" {...periodo} />
      {calidades.length === 0 ? (
        <p className="text-tenue">No se vendieron ni se perdieron lunas en estas fechas.</p>
      ) : (
        <Tabla
          columnas={["Calidad", "Unidades", "Vendido", "Costo", "Margen", "%", "Mermas y garantías"]}
        >
          {calidades.map((c) => (
            <tr key={c.id} className="tabular-nums">
              <td>{c.nombre}</td>
              <td>{c.unidades}</td>
              <td>{soles(c.neto)}</td>
              <td>{soles(c.costo)}</td>
              <td className={`font-medium ${Number(c.margen) < 0 ? "text-error" : ""}`}>
                {soles(c.margen)}
              </td>
              <td>{porcentaje(Number(c.margen), Number(c.netoConCosto))}</td>
              <td>
                {c.perdidas > 0
                  ? `${soles(c.costoPerdidas)} en ${c.perdidas} ${c.perdidas === 1 ? "luna" : "lunas"}`
                  : "—"}
              </td>
            </tr>
          ))}
          <tr className="font-semibold tabular-nums">
            <td>Total</td>
            <td>{sumar("unidades")}</td>
            <td>{soles(sumar("neto"))}</td>
            <td>{soles(sumar("costo"))}</td>
            <td>{soles(sumar("margen"))}</td>
            <td>{porcentaje(sumar("margen"), sumar("netoConCosto"))}</td>
            <td>{soles(sumar("costoPerdidas"))}</td>
          </tr>
        </Tabla>
      )}
      {sinCosto > 0 && (
        <div className="mt-4">
          <Aviso tipo="error">
            {sinCosto === 1
              ? "1 luna vendida no tiene costo registrado y no entra en el margen."
              : `${sinCosto} lunas vendidas no tienen costo registrado y no entran en el margen.`}
          </Aviso>
        </div>
      )}
      <p className="mt-6 text-sm text-tenue">
        El margen es lo vendido menos el costo de las lunas el día de la venta, ambos con IGV. Las
        mermas y garantías van aparte: no están restadas.
      </p>
    </>
  );
}

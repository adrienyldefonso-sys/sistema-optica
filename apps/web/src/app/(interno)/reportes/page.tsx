import type { ReactNode } from "react";
import { BarrasPorDia } from "@/componentes/barras";
import { Dato } from "@/componentes/dato";
import { Panel, Tabla, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { fechaDia } from "@/lib/fechas";
import { soles } from "@/lib/lunas";
import { GRUPOS, METODOS_PAGO, type ReporteVentas } from "@/lib/reportes";
import { exigirPermiso } from "@/lib/usuario";
import { completarDias, leerPeriodo, SelectorPeriodo } from "./periodo";

export default async function Ventas({ searchParams }: PageProps<"/reportes">) {
  const parametros = await searchParams;
  // Va antes de leer la fecha de hoy: Next no la admite hasta que hay una petición.
  await exigirPermiso("reportes");
  const periodo = leerPeriodo(parametros);
  const { resumen, porDia, porVendedor, porProducto, porMetodo } = await api<ReporteVentas>(
    `/reportes/ventas?${new URLSearchParams(periodo)}`,
  );
  const cifra = (monto: string) => <td className="whitespace-nowrap">{soles(monto)}</td>;
  return (
    <>
      <Titulo>Ventas</Titulo>
      <SelectorPeriodo ruta="/reportes" {...periodo} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Dato
          nombre="Vendido"
          valor={soles(resumen.neto)}
          detalle={`${resumen.ventas} ${resumen.ventas === 1 ? "venta" : "ventas"}`}
        />
        <Dato
          nombre="Cobrado"
          valor={soles(resumen.cobrado)}
          detalle="Dinero que entró en estas fechas"
        />
        <Dato
          nombre="Por cobrar"
          valor={soles(resumen.porCobrar)}
          detalle="De las ventas de estas fechas"
        />
        <Dato
          nombre="Descuentos"
          valor={soles(resumen.descuento)}
          detalle={`Devoluciones: ${soles(resumen.devuelto)}`}
        />
      </div>
      {resumen.ventas > 0 && periodo.desde !== periodo.hasta && (
        <div className="mb-6">
          <Panel>
            <BarrasPorDia dias={completarDias(periodo, porDia, { ventas: 0, neto: "0" })} />
          </Panel>
        </div>
      )}
      {resumen.ventas === 0 && porMetodo.length === 0 ? (
        <p className="text-tenue">No hubo ventas en estas fechas.</p>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Seccion titulo="Por producto" vacia={porProducto.length === 0}>
            <Tabla columnas={["Producto", "Unidades", "Vendido"]}>
              {porProducto.map((p) => (
                <tr key={`${p.grupo}-${p.nombre}`} className="tabular-nums">
                  <td>{p.nombre ? `Lunas ${p.nombre}` : GRUPOS[p.grupo]}</td>
                  <td>{p.unidades}</td>
                  {cifra(p.neto)}
                </tr>
              ))}
            </Tabla>
          </Seccion>
          <Seccion titulo="Por vendedor" vacia={porVendedor.length === 0}>
            <Tabla columnas={["Vendedor", "Ventas", "Vendido"]}>
              {porVendedor.map((v) => (
                <tr key={v.id} className="tabular-nums">
                  <td>{v.nombre}</td>
                  <td>{v.ventas}</td>
                  {cifra(v.neto)}
                </tr>
              ))}
            </Tabla>
          </Seccion>
          <Seccion titulo="Por método de pago" vacia={porMetodo.length === 0}>
            <Tabla columnas={["Método", "Cobrado"]}>
              {porMetodo.map((p) => (
                <tr key={p.metodo} className="tabular-nums">
                  <td>{METODOS_PAGO[p.metodo]}</td>
                  {cifra(p.monto)}
                </tr>
              ))}
            </Tabla>
          </Seccion>
          <Seccion titulo="Por día" vacia={porDia.length === 0}>
            <div className="max-h-96 overflow-auto">
              <Tabla columnas={["Día", "Ventas", "Vendido"]}>
                {porDia.toReversed().map((d) => (
                  <tr key={d.dia} className="tabular-nums">
                    <td className="whitespace-nowrap">{fechaDia(d.dia)}</td>
                    <td>{d.ventas}</td>
                    {cifra(d.neto)}
                  </tr>
                ))}
              </Tabla>
            </div>
          </Seccion>
        </div>
      )}
      <p className="mt-6 text-sm text-tenue">
        Los importes llevan IGV y ya descuentan rebajas y devoluciones. Una devolución se resta del
        día de su venta.
      </p>
    </>
  );
}

function Seccion({
  titulo,
  vacia,
  children,
}: {
  titulo: string;
  vacia: boolean;
  children: ReactNode;
}) {
  if (vacia) return null;
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">{titulo}</h2>
      {children}
    </section>
  );
}

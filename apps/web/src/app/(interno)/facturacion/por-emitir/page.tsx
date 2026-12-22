import Link from "next/link";
import { claseEnlace, Tabla, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { numeroComprobante } from "@/lib/facturacion";
import { fechaHora } from "@/lib/fechas";
import { soles } from "@/lib/lunas";
import { exigirPermiso } from "@/lib/usuario";
import { numeroVenta } from "@/lib/ventas";

type PorEmitir = {
  ventas: {
    id: string;
    numero: number;
    fecha: string;
    cliente: string | null;
    importe: string;
  }[];
  devoluciones: {
    id: string;
    serie: string;
    numero: number;
    cliente: string;
    importe: string;
  }[];
};

export default async function Pendientes() {
  await exigirPermiso("ventas", "gestionar");
  const { ventas, devoluciones } = await api<PorEmitir>("/comprobantes/por-emitir");
  return (
    <>
      <Titulo>Por emitir</Titulo>
      {ventas.length === 0 && devoluciones.length === 0 && (
        <p className="text-tenue">Todas las ventas tienen su comprobante.</p>
      )}
      {devoluciones.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-semibold">Devoluciones sin nota de crédito</h2>
          <Tabla columnas={["Comprobante", "Cliente", "Falta acreditar"]}>
            {devoluciones.map((d) => (
              <tr key={d.id} className="tabular-nums">
                <td>
                  <Link href={`/facturacion/${d.id}`} className={claseEnlace}>
                    {numeroComprobante(d)}
                  </Link>
                </td>
                <td>{d.cliente}</td>
                <td>{soles(d.importe)}</td>
              </tr>
            ))}
          </Tabla>
        </section>
      )}
      {ventas.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Ventas sin comprobante</h2>
          <Tabla columnas={["Venta", "Fecha", "Cliente", "Importe", ""]}>
            {ventas.map((v) => (
              <tr key={v.id} className="tabular-nums">
                <td>{numeroVenta(v.numero)}</td>
                <td>{fechaHora(v.fecha)}</td>
                <td>{v.cliente ?? "Mostrador"}</td>
                <td className="whitespace-nowrap">{soles(v.importe)}</td>
                <td>
                  <Link href={`/facturacion/nuevo?ventaId=${v.id}`} className={claseEnlace}>
                    Emitir
                  </Link>
                </td>
              </tr>
            ))}
          </Tabla>
        </section>
      )}
    </>
  );
}

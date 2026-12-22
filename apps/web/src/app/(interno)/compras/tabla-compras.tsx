import Link from "next/link";
import { claseEnlace, Etiqueta, Tabla } from "@/componentes/ui";
import { ESTADOS_COMPRA, type Compra } from "@/lib/compras";
import { diaDe, fechaDia, hoy } from "@/lib/fechas";
import { soles } from "@/lib/lunas";

export function EstadoCompra({ compra }: { compra: Compra }) {
  const { nombre, tono } = ESTADOS_COMPRA[compra.estado];
  const esperada = compra.fechaEsperada?.slice(0, 10);
  const enCamino = compra.estado === "PENDIENTE" || compra.estado === "PARCIAL";
  return (
    <>
      <Etiqueta tono={tono}>{nombre}</Etiqueta>{" "}
      {enCamino && esperada && esperada < hoy() && <Etiqueta tono="error">Atrasada</Etiqueta>}
    </>
  );
}

export function TablaCompras({ compras }: { compras: Compra[] }) {
  return (
    <Tabla columnas={["Orden", "Proveedor", "Fecha", "Llega", "Recibido", "Total", "Estado"]}>
      {compras.map((compra) => (
        <tr key={compra.id} className="tabular-nums">
          <td>
            <Link href={`/compras/${compra.id}`} className={claseEnlace}>
              N.º {compra.numero}
            </Link>
          </td>
          <td>{compra.proveedor.razonSocial}</td>
          <td className="whitespace-nowrap">{fechaDia(diaDe(compra.creadaEn))}</td>
          <td className="whitespace-nowrap">
            {compra.fechaEsperada ? fechaDia(compra.fechaEsperada) : "—"}
          </td>
          <td className="whitespace-nowrap">
            {compra.recibidas} de {compra.unidades}
          </td>
          <td className="whitespace-nowrap">{soles(compra.total)}</td>
          <td>
            <EstadoCompra compra={compra} />
          </td>
        </tr>
      ))}
    </Tabla>
  );
}

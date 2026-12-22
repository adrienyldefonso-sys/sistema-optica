import Link from "next/link";
import { claseEnlace, Etiqueta, Tabla } from "@/componentes/ui";
import {
  type Comprobante,
  DOCUMENTOS_SUNAT,
  ESTADOS_COMPROBANTE,
  type LineaComprobante,
  numeroComprobante,
  TIPOS_COMPROBANTE,
} from "@/lib/facturacion";
import { fechaHora } from "@/lib/fechas";
import { soles } from "@/lib/lunas";

export function AvisoPrueba() {
  return (
    <p className="mb-6 rounded-md bg-alerta-suave px-3 py-2.5 text-sm text-alerta">
      <strong>Modo de prueba:</strong> los comprobantes no se envían a SUNAT ni tienen valor
      tributario. Sigue entregando los que usas ahora.
    </p>
  );
}

export function EstadoComprobante({ estado, anulado }: Pick<Comprobante, "estado" | "anulado">) {
  const { nombre, tono } = ESTADOS_COMPROBANTE[estado];
  return (
    <>
      <Etiqueta tono={tono}>{nombre}</Etiqueta> {anulado && <Etiqueta>Anulado con nota</Etiqueta>}
    </>
  );
}

export const documentoCliente = (c: Pick<Comprobante, "clienteTipo" | "clienteNumero">) =>
  c.clienteTipo === "0"
    ? DOCUMENTOS_SUNAT["0"]
    : `${DOCUMENTOS_SUNAT[c.clienteTipo] ?? ""} ${c.clienteNumero}`;

export function TablaComprobantes({ comprobantes }: { comprobantes: Comprobante[] }) {
  return (
    <Tabla columnas={["Número", "Fecha", "Cliente", "Total", "Estado"]}>
      {comprobantes.map((c) => (
        <tr key={c.id} className="tabular-nums">
          <td className="whitespace-nowrap">
            <Link href={`/facturacion/${c.id}`} className={claseEnlace}>
              {numeroComprobante(c)}
            </Link>
            <span className="block text-sm text-tenue">{TIPOS_COMPROBANTE[c.tipo]}</span>
          </td>
          <td>{fechaHora(c.emitidoEn)}</td>
          <td>
            {c.clienteNombre}
            <span className="block text-sm text-tenue">{documentoCliente(c)}</span>
          </td>
          <td className="whitespace-nowrap">
            {c.tipo.startsWith("NOTA") && "−"}
            {soles(c.total)}
          </td>
          <td>
            <EstadoComprobante {...c} />
          </td>
        </tr>
      ))}
    </Tabla>
  );
}

export function LineasComprobante({
  lineas,
  gravada,
  igv,
  total,
}: {
  lineas: LineaComprobante[];
  gravada: string;
  igv: string;
  total: string;
}) {
  const pie = [
    ["Op. gravada", gravada],
    ["IGV 18 %", igv],
    ["Total", total],
  ];
  return (
    <Tabla columnas={["Producto", "Cantidad", "Importe"]}>
      {lineas.map((l, i) => (
        <tr key={i} className="tabular-nums">
          <td>{l.descripcion}</td>
          <td>{l.cantidad}</td>
          <td className="whitespace-nowrap">{soles(l.importe)}</td>
        </tr>
      ))}
      {pie.map(([nombre, monto]) => (
        <tr key={nombre} className={`tabular-nums ${nombre === "Total" ? "font-semibold" : ""}`}>
          <td colSpan={2}>{nombre}</td>
          <td className="whitespace-nowrap">{soles(monto)}</td>
        </tr>
      ))}
    </Tabla>
  );
}

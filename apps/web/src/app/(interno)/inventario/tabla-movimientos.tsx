import Link from "next/link";
import { Tabla } from "@/componentes/ui";
import { fechaHora } from "@/lib/fechas";
import { soles, textoMedida, TIPOS_MOVIMIENTO, TIPOS_VISION, type Movimiento } from "@/lib/lunas";

/** `conLuna`: agrega la columna de la luna, cuando la tabla mezcla varias. */
export function TablaMovimientos({
  movimientos,
  conLuna = false,
  conCosto,
}: {
  movimientos: Movimiento[];
  conLuna?: boolean;
  conCosto: boolean;
}) {
  const columnas = [
    "Fecha",
    ...(conLuna ? ["Luna"] : []),
    "Movimiento",
    "Cantidad",
    "Saldo",
    ...(conCosto ? ["Costo unit."] : []),
    "Detalle",
    "Quién",
  ];
  return (
    <Tabla columnas={columnas}>
      {movimientos.map((m) => (
        <tr key={m.id}>
          <td className="whitespace-nowrap">{fechaHora(m.fecha)}</td>
          {conLuna && m.lunaVariante && (
            <td className="whitespace-nowrap">
              <Link
                href={`/inventario/lunas/${m.lunaVariante.id}`}
                prefetch={false}
                className="font-medium text-marca underline underline-offset-4"
              >
                {textoMedida(m.lunaVariante)}
              </Link>
              <span className="block text-sm text-tenue">
                {m.lunaVariante.calidad.nombre} · {TIPOS_VISION[m.lunaVariante.tipoVision]}
              </span>
            </td>
          )}
          <td>{TIPOS_MOVIMIENTO[m.tipo]}</td>
          <td className={`font-medium tabular-nums ${m.cantidad > 0 ? "text-exito" : "text-error"}`}>
            {m.cantidad > 0 && "+"}
            {m.cantidad}
          </td>
          <td className="tabular-nums">{m.saldo}</td>
          {conCosto && (
            <td className="whitespace-nowrap tabular-nums">{soles(m.costoUnitario ?? 0)}</td>
          )}
          <td>
            {[m.proveedor?.razonSocial, m.documento, m.lote && `Lote ${m.lote.codigo}`, m.motivo]
              .filter(Boolean)
              .join(" · ")}
          </td>
          <td>{m.usuario.nombre}</td>
        </tr>
      ))}
    </Tabla>
  );
}

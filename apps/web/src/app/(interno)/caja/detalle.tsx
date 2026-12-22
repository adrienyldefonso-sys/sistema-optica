import Link from "next/link";
import { claseEnlace, Panel, Tabla } from "@/componentes/ui";
import { nombreCompleto } from "@/lib/clinica";
import { fechaHora } from "@/lib/fechas";
import { soles } from "@/lib/lunas";
import { METODOS_PAGO, numeroVenta, type CajaDetalle } from "@/lib/ventas";

/** Totales por método y cada cobro o movimiento, de lo más nuevo a lo más antiguo. */
export function Totales({ caja }: { caja: CajaDetalle }) {
  const { metodos, ingresos, egresos, efectivo } = caja.totales;
  const cobrado = metodos.find((m) => m.metodo === "EFECTIVO")!.monto;
  return (
    <div className="grid items-start gap-6 md:grid-cols-2">
      <Panel titulo="Efectivo">
        <dl className="flex flex-col gap-2 tabular-nums">
          <Fila nombre="Al abrir" monto={caja.montoInicial} />
          <Fila nombre="Cobrado en ventas" monto={cobrado} />
          <Fila nombre="Otros ingresos" monto={ingresos} />
          <Fila nombre="Salidas" monto={-Number(egresos)} />
          <Fila nombre="Debe haber" monto={efectivo} fuerte />
        </dl>
      </Panel>
      <Panel titulo="Otros medios de pago">
        <dl className="flex flex-col gap-2 tabular-nums">
          {metodos
            .filter((m) => m.metodo !== "EFECTIVO")
            .map((m) => (
              <Fila key={m.metodo} nombre={METODOS_PAGO[m.metodo]} monto={m.monto} />
            ))}
        </dl>
      </Panel>
    </div>
  );
}

function Fila({
  nombre,
  monto,
  fuerte = false,
}: {
  nombre: string;
  monto: string | number;
  fuerte?: boolean;
}) {
  return (
    <div
      className={`flex justify-between ${fuerte ? "border-t border-linea pt-2 text-lg font-semibold" : ""}`}
    >
      <dt>{nombre}</dt>
      <dd>{soles(monto)}</dd>
    </div>
  );
}

export function Operaciones({ caja }: { caja: CajaDetalle }) {
  const filas = [
    ...caja.pagos.map((p) => ({
      id: p.id,
      fecha: p.fecha,
      usuario: p.usuario.nombre,
      monto: Number(p.monto),
      medio: METODOS_PAGO[p.metodo] + (p.referencia ? `, op. ${p.referencia}` : ""),
      detalle: (
        <>
          <Link href={`/ventas/${p.venta.id}`} className={claseEnlace}>
            {numeroVenta(p.venta.numero)}
          </Link>{" "}
          {p.venta.paciente ? nombreCompleto(p.venta.paciente) : "Mostrador"}
          {Number(p.monto) < 0 && " (reembolso)"}
        </>
      ),
    })),
    ...caja.movimientos.map((m) => ({
      id: m.id,
      fecha: m.fecha,
      usuario: m.usuario.nombre,
      monto: m.tipo === "EGRESO" ? -Number(m.monto) : Number(m.monto),
      medio: METODOS_PAGO.EFECTIVO as string,
      detalle: m.concepto,
    })),
  ].sort((a, b) => b.fecha.localeCompare(a.fecha));
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">Operaciones</h2>
      {filas.length === 0 ? (
        <p className="text-tenue">Todavía no hay cobros ni movimientos.</p>
      ) : (
        <Tabla columnas={["Fecha", "Detalle", "Medio", "Monto", "Quién"]}>
          {filas.map((f) => (
            <tr key={f.id}>
              <td className="whitespace-nowrap">{fechaHora(f.fecha)}</td>
              <td>{f.detalle}</td>
              <td>{f.medio}</td>
              <td
                className={`font-medium whitespace-nowrap tabular-nums ${f.monto < 0 ? "text-error" : ""}`}
              >
                {soles(f.monto)}
              </td>
              <td>{f.usuario}</td>
            </tr>
          ))}
        </Tabla>
      )}
    </section>
  );
}

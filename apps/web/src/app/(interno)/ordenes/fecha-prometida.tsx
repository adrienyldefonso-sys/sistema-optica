import { Etiqueta } from "@/componentes/ui";
import { fechaDia, hoy } from "@/lib/fechas";
import type { OrdenEnLista } from "@/lib/ventas";

/** La fecha prometida, y si la orden va atrasada o se entrega hoy (RF-41). */
export function FechaPrometida({
  orden: { fechaPrometida, estado },
}: {
  orden: Pick<OrdenEnLista, "fechaPrometida" | "estado">;
}) {
  const dia = fechaPrometida.slice(0, 10);
  const pendiente = !["LISTA", "ENTREGADA", "ANULADA"].includes(estado);
  return (
    <span className="whitespace-nowrap">
      {fechaDia(fechaPrometida)}{" "}
      {pendiente && dia < hoy() && <Etiqueta tono="error">Atrasada</Etiqueta>}
      {pendiente && dia === hoy() && <Etiqueta tono="alerta">Es hoy</Etiqueta>}
    </span>
  );
}

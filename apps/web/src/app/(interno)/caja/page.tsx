import { Panel, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { fechaHora } from "@/lib/fechas";
import { exigirPermiso } from "@/lib/usuario";
import type { CajaDetalle } from "@/lib/ventas";
import { Operaciones, Totales } from "./detalle";
import { Abrir, Cerrar, Mover } from "./formularios";

export default async function CajaDeHoy() {
  const { sede } = await exigirPermiso("caja");
  const { caja } = await api<{ caja: CajaDetalle | null }>("/caja/actual");
  if (!caja) {
    return (
      <div className="max-w-md">
        <Titulo>Caja cerrada</Titulo>
        <Panel>
          <p className="mb-4">
            Ábrela para registrar los cobros de {sede.nombre}. Hay una sola caja por sede.
          </p>
          <Abrir />
        </Panel>
      </div>
    );
  }
  return (
    <>
      <Titulo>Caja abierta</Titulo>
      <p className="-mt-4 mb-6 text-tenue">
        La abrió {caja.abiertaPor.nombre}, {fechaHora(caja.abiertaEn)}
      </p>
      <div className="flex flex-col gap-6">
        <Totales caja={caja} />
        <div className="grid items-start gap-6 md:grid-cols-2">
          <Panel titulo="Entró o salió efectivo">
            <Mover />
          </Panel>
          <Panel titulo="Cierre y arqueo">
            <Cerrar />
          </Panel>
        </div>
        <Operaciones caja={caja} />
      </div>
    </>
  );
}

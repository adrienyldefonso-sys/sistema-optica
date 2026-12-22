import { Aviso, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { fechaHora } from "@/lib/fechas";
import { soles } from "@/lib/lunas";
import { noEncontrado } from "@/lib/paginas";
import { exigirPermiso } from "@/lib/usuario";
import { sumar, type CajaDetalle } from "@/lib/ventas";
import { Operaciones, Totales } from "../detalle";

export default async function VerCaja({ params }: PageProps<"/caja/[id]">) {
  const { id } = await params;
  await exigirPermiso("caja");
  const caja = await api<CajaDetalle>(`/caja/${encodeURIComponent(id)}`).catch(noEncontrado);
  const diferencia = sumar([caja.montoArqueo ?? 0, -Number(caja.montoEsperado)]);
  return (
    <>
      <Titulo>Caja del {fechaHora(caja.abiertaEn)}</Titulo>
      <div className="flex flex-col gap-6">
        {caja.cerradaEn && (
          <>
            <p className="-mt-4 text-tenue">
              La abrió {caja.abiertaPor.nombre} y la cerró {caja.cerradaPor?.nombre},{" "}
              {fechaHora(caja.cerradaEn)}
            </p>
            <Aviso tipo={diferencia === 0 ? "exito" : "error"}>
              Se contaron {soles(caja.montoArqueo ?? 0)}.{" "}
              {diferencia === 0
                ? "La caja cuadró."
                : `${diferencia < 0 ? "Faltaron" : "Sobraron"} ${soles(Math.abs(diferencia))}.`}
            </Aviso>
          </>
        )}
        {caja.observaciones && <p className="break-words">{caja.observaciones}</p>}
        <Totales caja={caja} />
        <Operaciones caja={caja} />
      </div>
    </>
  );
}

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { claseEnlace, Panel, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { type Preparacion } from "@/lib/facturacion";
import { noEncontrado } from "@/lib/paginas";
import { exigirPermiso, puede } from "@/lib/usuario";
import { numeroVenta } from "@/lib/ventas";
import { emitirComprobante } from "../acciones";
import { AvisoPrueba, LineasComprobante } from "../partes";
import { FormularioEmision } from "./formulario-emision";

/** Otros módulos enlazan aquí con `?ventaId=`; si ya se emitió, muestra el comprobante. */
export default async function NuevoComprobante({
  searchParams,
}: PageProps<"/facturacion/nuevo">) {
  const { ventaId } = await searchParams;
  const usuario = await exigirPermiso("ventas", "gestionar");
  if (typeof ventaId !== "string") notFound();
  const datos = await api<Preparacion>(
    `/comprobantes/preparar?${new URLSearchParams({ ventaId })}`,
  ).catch(noEncontrado);
  if (datos.comprobanteId) redirect(`/facturacion/${datos.comprobanteId}`);
  const { venta } = datos;
  const confirmada = venta.estado === "PENDIENTE_PAGO" || venta.estado === "PAGADA";
  return (
    <>
      <Titulo>Comprobante de la venta {numeroVenta(venta.numero)}</Titulo>
      {datos.modo === "PRUEBA" && <AvisoPrueba />}
      {!confirmada || Number(datos.total) <= 0 ? (
        <p>Solo se emite el comprobante de una venta confirmada y con importe.</p>
      ) : datos.faltanDatosFiscales ? (
        <p>
          Antes de emitir faltan los datos fiscales de la óptica.{" "}
          {puede(usuario, "sedes", "gestionar") ? (
            <Link href="/facturacion/datos" className={claseEnlace}>
              Registrarlos
            </Link>
          ) : (
            "Los registra el administrador."
          )}
        </p>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[2fr_3fr]">
          <Panel>
            <FormularioEmision
              accion={emitirComprobante.bind(null, venta.id)}
              cliente={datos.cliente}
              exigeDocumento={datos.exigeDocumento}
            />
          </Panel>
          <LineasComprobante {...datos} />
        </div>
      )}
    </>
  );
}

import Link from "next/link";
import { EnviarPdf } from "@/componentes/enviar-pdf";
import { Formulario } from "@/componentes/formulario";
import {
  Aviso,
  Campo,
  claseBoton,
  claseEnlace,
  Panel,
  Tabla,
  Titulo,
} from "@/componentes/ui";
import { api } from "@/lib/api";
import { producto, type CompraDetalle } from "@/lib/compras";
import { fechaDia, fechaHora } from "@/lib/fechas";
import { soles, type Proveedor } from "@/lib/lunas";
import { noEncontrado } from "@/lib/paginas";
import { exigirPermiso } from "@/lib/usuario";
import { cerrarCompra, editarCompra, pedirCompra, recibirCompra } from "../acciones";
import { FormularioCompra } from "../formulario-compra";
import { EstadoCompra } from "../tabla-compras";
import { FormularioRecepcion } from "./formulario-recepcion";

export default async function VerCompra({ params }: PageProps<"/compras/[id]">) {
  const { id } = await params;
  await exigirPermiso("compras", "gestionar");
  const compra = await api<CompraDetalle>(`/compras/${encodeURIComponent(id)}`).catch(
    noEncontrado,
  );
  const { estado, lineas, recepciones, proveedor } = compra;
  const borrador = estado === "BORRADOR";
  const enCamino = estado === "PENDIENTE" || estado === "PARCIAL";
  const vacia = lineas.length === 0;

  return (
    <>
      <Titulo
        accion={
          !vacia &&
          estado !== "ANULADA" && (
            <div className="flex flex-wrap gap-3">
              <EnviarPdf
                ruta={`/compras/${compra.id}/pdf`}
                nombre={`orden-de-compra-${compra.numero}.pdf`}
              />
              <a
                href={`/compras/${compra.id}/pdf`}
                target="_blank"
                className={claseBoton("secundario")}
              >
                Imprimir
              </a>
            </div>
          )
        }
      >
        Orden de compra N.º {compra.numero}
      </Titulo>
      <p className="-mt-4 mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-tenue">
        <EstadoCompra compra={compra} />
        <Link href={`/compras/proveedores/${proveedor.id}`} className={claseEnlace}>
          {proveedor.razonSocial}
        </Link>
        <span>
          La creó {compra.creadaPor.nombre}, {fechaHora(compra.creadaEn)}
        </span>
        {compra.fechaEsperada && <span>Debería llegar el {fechaDia(compra.fechaEsperada)}</span>}
      </p>
      {compra.cerradaPor && compra.cerradaEn && (
        <div className="mb-6">
          <Aviso tipo="error">
            {estado === "ANULADA" ? "La anuló" : "La cerró"} {compra.cerradaPor.nombre},{" "}
            {fechaHora(compra.cerradaEn)}: {compra.motivoCierre}
          </Aviso>
        </div>
      )}
      {!borrador && compra.observaciones && (
        <p className="mb-6 break-words">{compra.observaciones}</p>
      )}

      {enCamino && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-semibold">Registrar una entrega</h2>
          <FormularioRecepcion
            // Tras cada entrega el formulario empieza de nuevo con lo que falta.
            key={compra.recibidas}
            accion={recibirCompra.bind(null, compra.id)}
            lineas={lineas.filter((l) => l.recibido < l.cantidad)}
          />
        </section>
      )}

      <h2 className="mb-3 text-lg font-semibold">Productos</h2>
      {vacia ? (
        <p className="text-tenue">La orden todavía no tiene productos.</p>
      ) : (
        <div className="max-h-[70vh] overflow-auto">
          <Tabla columnas={["Producto", "Pedido", "Recibido", "Costo con IGV", "Importe"]}>
            {lineas.map((linea) => {
              const { nombre, detalle } = producto(linea);
              return (
                <tr key={linea.id} className="tabular-nums">
                  <td>
                    {nombre}
                    <span className="block text-sm text-tenue">{detalle}</span>
                  </td>
                  <td>{linea.cantidad}</td>
                  <td>{linea.recibido}</td>
                  <td>{soles(linea.costoUnitario)}</td>
                  <td>{soles(Number(linea.costoUnitario) * linea.cantidad)}</td>
                </tr>
              );
            })}
            <tr className="font-semibold tabular-nums">
              <td>Total</td>
              <td>{compra.unidades}</td>
              <td>{compra.recibidas}</td>
              <td />
              <td>{soles(compra.total)}</td>
            </tr>
          </Tabla>
        </div>
      )}
      {borrador && (
        <p className="mt-4 flex flex-wrap gap-3">
          <Link href={`/compras/${compra.id}/lunas`} className={claseBoton("secundario")}>
            Agregar o cambiar lunas
          </Link>
          <Link href={`/compras/${compra.id}/articulos`} className={claseBoton("secundario")}>
            Agregar o cambiar monturas y accesorios
          </Link>
        </p>
      )}

      {recepciones.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">Entregas</h2>
          <Tabla columnas={["Fecha", "Documento", "Unidades", "Total", "Recibió"]}>
            {recepciones.map((r) => (
              <tr key={r.id} className="tabular-nums">
                <td>{fechaHora(r.fecha)}</td>
                <td>{r.documento}</td>
                <td>{r.unidades}</td>
                <td>{soles(r.total)}</td>
                <td>{r.usuario.nombre}</td>
              </tr>
            ))}
          </Tabla>
        </section>
      )}

      {(borrador || enCamino) && (
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
          {borrador && !vacia && (
            <Panel titulo="Marcar como pedida">
              <p className="mb-4">
                Hazlo cuando ya la enviaste al proveedor. Después no se podrá cambiar, y podrás
                registrar lo que vaya llegando.
              </p>
              <Formulario accion={pedirCompra.bind(null, compra.id)} enviar="Ya la pedí" />
            </Panel>
          )}
          {borrador && (
            <Panel titulo="Datos de la orden">
              <FormularioCompra
                accion={editarCompra.bind(null, compra.id)}
                enviar="Guardar cambios"
                compra={compra}
                proveedores={(await api<Proveedor[]>("/proveedores"))
                  .filter((p) => p.activo || p.id === proveedor.id)
                  .map((p) => [p.id, p.razonSocial])}
              />
            </Panel>
          )}
          <Panel titulo={estado === "PARCIAL" ? "Cerrar incompleta" : "Anular la orden"}>
            <p className="mb-4">
              {estado === "PARCIAL"
                ? "Úsalo si lo que falta ya no llegará. Lo recibido se queda en el stock."
                : "El stock no cambia."}
            </p>
            <Formulario
              accion={cerrarCompra.bind(null, compra.id)}
              enviar={estado === "PARCIAL" ? "Cerrar orden" : "Anular orden"}
              variante="secundario"
            >
              {(valores) => (
                <Campo
                  etiqueta="Motivo"
                  name="motivo"
                  defaultValue={valores.motivo}
                  minLength={3}
                  maxLength={200}
                  autoComplete="off"
                  required
                />
              )}
            </Formulario>
          </Panel>
        </div>
      )}
    </>
  );
}

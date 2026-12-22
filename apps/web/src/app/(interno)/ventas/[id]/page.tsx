import Link from "next/link";
import type { ReactNode } from "react";
import { EnviarPdf } from "@/componentes/enviar-pdf";
import {
  Aviso,
  claseBoton,
  claseEnlace,
  Etiqueta,
  Panel,
  Tabla,
  Titulo,
} from "@/componentes/ui";
import { api } from "@/lib/api";
import { documento, ESTADOS_ORDEN, ESTADOS_VENTA, nombreCompleto } from "@/lib/clinica";
import { fechaDia, fechaHora, hoy } from "@/lib/fechas";
import { soles } from "@/lib/lunas";
import { noEncontrado } from "@/lib/paginas";
import { exigirPermiso } from "@/lib/usuario";
import {
  METODOS_PAGO,
  numeroVenta,
  TIPOS_DEVOLUCION,
  TONOS_VENTA,
  type CajaDetalle,
  type Laboratorio,
  type Venta,
} from "@/lib/ventas";
import { Anular, Cobrar, Confirmar, Devolver } from "./operaciones";

export default async function VerVenta({ params }: PageProps<"/ventas/[id]">) {
  const { id } = await params;
  await exigirPermiso("ventas");
  const venta = await api<Venta>(`/ventas/${encodeURIComponent(id)}`).catch(noEncontrado);
  const [{ caja }, laboratorios] = await Promise.all([
    api<{ caja: CajaDetalle | null }>("/caja/actual"),
    api<Laboratorio[]>("/ordenes/laboratorios"),
  ]);
  const cotizacion = venta.estado === "COTIZACION";
  const vigente = venta.estado === "PENDIENTE_PAGO" || venta.estado === "PAGADA";
  const vencida = venta.validaHasta.slice(0, 10) < hoy();
  const entregada = venta.ordenes.some((o) => o.estado === "ENTREGADA");
  const quedaAlgo = venta.lineas.some((l) => l.cantidad > l.devueltas);
  const pdf = `/ventas/${venta.id}/pdf`;
  return (
    <>
      <Titulo
        accion={
          <div className="flex flex-wrap gap-3">
            {cotizacion && (
              <Link href={`/ventas/${venta.id}/editar`} className={claseBoton("secundario")}>
                Cambiar
              </Link>
            )}
            <EnviarPdf ruta={pdf} nombre={`${numeroVenta(venta.numero)}.pdf`} />
            <a href={pdf} target="_blank" className={claseBoton("secundario")}>
              Imprimir
            </a>
            {vigente && (
              <Link
                href={`/facturacion/nuevo?ventaId=${venta.id}`}
                className={claseBoton("secundario")}
              >
                Comprobante
              </Link>
            )}
          </div>
        }
      >
        {cotizacion ? "Cotización" : "Venta"} {numeroVenta(venta.numero)}{" "}
        <Etiqueta tono={TONOS_VENTA[venta.estado]}>{ESTADOS_VENTA[venta.estado]}</Etiqueta>
      </Titulo>
      <p className="-mt-3 mb-6 text-tenue">
        {venta.paciente ? (
          <>
            <Link href={`/pacientes/${venta.paciente.id}`} className={claseEnlace}>
              {nombreCompleto(venta.paciente)}
            </Link>
            , {documento(venta.paciente)}
          </>
        ) : (
          "Venta de mostrador"
        )}
        . {fechaHora(venta.fecha)}, {venta.vendedor.nombre}
        {venta.recetaId && (
          <>
            .{" "}
            <Link href={`/recetas/${venta.recetaId}`} className={claseEnlace}>
              Ver la receta
            </Link>
          </>
        )}
      </p>
      <div className="flex flex-col gap-6">
        {venta.motivoAnulada && <Aviso tipo="error">Anulada: {venta.motivoAnulada}</Aviso>}
        <Tabla columnas={["Descripción", "Cantidad", "Precio", "Importe"]}>
          {venta.lineas.map((l) => {
            const luna = venta.lunas.find((o) => o.ojo === l.ojo);
            return (
              <tr key={l.id}>
                <td>
                  {l.descripcion}{" "}
                  {l.devueltas > 0 && (
                    <Etiqueta tono="error">
                      {l.devueltas === l.cantidad ? "Devuelto" : `${l.devueltas} devueltos`}
                    </Etiqueta>
                  )}
                  {luna &&
                    (luna.origen === "STOCK" ? (
                      <Etiqueta tono="exito">En stock</Etiqueta>
                    ) : (
                      <Etiqueta tono="alerta">Pedir al laboratorio</Etiqueta>
                    ))}
                  {cotizacion && l.articulo && l.articulo.stock < l.cantidad && (
                    <Etiqueta tono="error">
                      {l.articulo.stock === 0 ? "Agotado" : `Solo hay ${l.articulo.stock}`}
                    </Etiqueta>
                  )}
                </td>
                <td className="tabular-nums">{l.cantidad}</td>
                <td className="whitespace-nowrap tabular-nums">{soles(l.precioUnitario)}</td>
                <td className="whitespace-nowrap tabular-nums">{soles(l.importe)}</td>
              </tr>
            );
          })}
        </Tabla>
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
          <div className="flex min-w-0 flex-col gap-6 lg:order-none">
            {cotizacion && (
              <Panel titulo="Confirmar la venta">
                {vencida ? (
                  <p>
                    Esta cotización venció el {fechaDia(venta.validaHasta)}.{" "}
                    <Link href={`/ventas/${venta.id}/editar`} className={claseEnlace}>
                      Ábrela y guárdala
                    </Link>{" "}
                    para actualizar los precios.
                  </p>
                ) : (
                  <>
                    {!caja && <CajaCerrada />}
                    <Confirmar venta={venta} laboratorios={laboratorios} hoy={hoy()} />
                  </>
                )}
              </Panel>
            )}
            {venta.estado === "PENDIENTE_PAGO" && (
              <Panel titulo={`Cobrar el saldo de ${soles(venta.saldo)}`}>
                {!caja && <CajaCerrada />}
                <Cobrar venta={venta} />
              </Panel>
            )}
            {venta.ordenes.length > 0 && (
              <Panel titulo="Órdenes de trabajo">
                <ul className="flex flex-col gap-2">
                  {venta.ordenes.map((o) => (
                    <li key={o.id}>
                      <Link href={`/ordenes/${o.id}`} className={claseEnlace}>
                        {o.codigo}
                      </Link>{" "}
                      {o.garantia && <Etiqueta>Garantía</Etiqueta>}{" "}
                      <Etiqueta tono={o.estado === "LISTA" ? "exito" : "neutro"}>
                        {ESTADOS_ORDEN[o.estado]}
                      </Etiqueta>{" "}
                      para el {fechaDia(o.fechaPrometida)}
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
            {venta.devoluciones.length > 0 && (
              <Panel titulo="Devoluciones y garantías">
                <ul className="flex flex-col gap-3">
                  {venta.devoluciones.map((d) => (
                    <li key={d.id}>
                      <p>
                        <strong>{TIPOS_DEVOLUCION[d.tipo]}</strong>
                        {Number(d.importe) > 0 && ` por ${soles(d.importe)}`}: {d.motivo}
                      </p>
                      <p className="text-sm text-tenue">
                        {d.lineas
                          .map(
                            (l) =>
                              `${l.cantidad} × ${l.linea.descripcion}${l.reingresa ? " (volvió al stock)" : ""}`,
                          )
                          .join("; ")}
                        . {fechaHora(d.fecha)}, {d.usuario.nombre}
                      </p>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
            {vigente && quedaAlgo && (
              <Desplegable titulo="Registrar una devolución o garantía">
                <Devolver venta={venta} laboratorios={laboratorios} hoy={hoy()} />
              </Desplegable>
            )}
            {(cotizacion || (vigente && !entregada)) && (
              <Desplegable titulo={cotizacion ? "Anular la cotización" : "Anular la venta"}>
                <Anular venta={venta} />
              </Desplegable>
            )}
          </div>
          <div className="order-first lg:order-none">
            <Panel titulo="Importe">
              <dl className="flex flex-col gap-2 tabular-nums">
                {Number(venta.descuento) > 0 && (
                  <>
                    <Monto nombre="Subtotal">{soles(venta.subtotal)}</Monto>
                    <Monto nombre="Descuento">-{soles(venta.descuento)}</Monto>
                  </>
                )}
                <Monto nombre="Total" fuerte>
                  {soles(venta.total)}
                </Monto>
                {Number(venta.devuelto) > 0 && (
                  <Monto nombre="Devuelto">-{soles(venta.devuelto)}</Monto>
                )}
                {venta.pagos.map((p) => (
                  <Monto
                    key={p.id}
                    nombre={`${Number(p.monto) < 0 ? "Reembolso" : "Pago"}, ${METODOS_PAGO[p.metodo].toLowerCase()}`}
                    detalle={[fechaHora(p.fecha), p.referencia && `op. ${p.referencia}`]
                      .filter(Boolean)
                      .join(", ")}
                  >
                    {soles(p.monto)}
                  </Monto>
                ))}
                {vigente && (
                  <Monto nombre="Saldo" fuerte>
                    {soles(venta.saldo)}
                  </Monto>
                )}
              </dl>
              {cotizacion && !vencida && (
                <p className="mt-4 text-sm text-tenue">
                  Precios válidos hasta el {fechaDia(venta.validaHasta)}.
                </p>
              )}
              {venta.monturaPropia && (
                <p className="mt-4 break-words">
                  <span className="block text-sm text-tenue">Montura del cliente</span>
                  {venta.monturaPropia}
                </p>
              )}
              {venta.observaciones && (
                <p className="mt-4 break-words">
                  <span className="block text-sm text-tenue">Observaciones</span>
                  {venta.observaciones}
                </p>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </>
  );
}

function CajaCerrada() {
  return (
    <div className="mb-4">
      <Aviso tipo="error">
        La caja está cerrada.{" "}
        <Link href="/caja" className="font-medium underline underline-offset-4">
          Ábrela
        </Link>{" "}
        antes de cobrar.
      </Aviso>
    </div>
  );
}

function Desplegable({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Panel>
      <details>
        <summary className="cursor-pointer font-medium text-marca">{titulo}</summary>
        <div className="mt-4">{children}</div>
      </details>
    </Panel>
  );
}

function Monto({
  nombre,
  detalle,
  fuerte = false,
  children,
}: {
  nombre: string;
  detalle?: string;
  fuerte?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`flex justify-between gap-4 ${fuerte ? "text-lg font-semibold" : ""}`}>
      <dt>
        {nombre}
        {detalle && <span className="block text-sm text-tenue">{detalle}</span>}
      </dt>
      <dd className="whitespace-nowrap">{children}</dd>
    </div>
  );
}

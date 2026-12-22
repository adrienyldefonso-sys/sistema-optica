import Link from "next/link";
import { EnviarPdf } from "@/componentes/enviar-pdf";
import { Formulario } from "@/componentes/formulario";
import { claseBoton, claseEnlace, Panel, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import {
  type ComprobanteDetalle,
  MOTIVOS_NOTA,
  numeroComprobante,
  TIPOS_COMPROBANTE,
} from "@/lib/facturacion";
import { fechaHora } from "@/lib/fechas";
import { soles } from "@/lib/lunas";
import { noEncontrado } from "@/lib/paginas";
import { exigirPermiso, puede } from "@/lib/usuario";
import { numeroVenta } from "@/lib/ventas";
import { emitirNota, reintentarEnvio } from "../acciones";
import {
  AvisoPrueba,
  documentoCliente,
  EstadoComprobante,
  LineasComprobante,
  TablaComprobantes,
} from "../partes";

export default async function VerComprobante({ params }: PageProps<"/facturacion/[id]">) {
  const { id } = await params;
  const usuario = await exigirPermiso("ventas");
  const c = await api<ComprobanteDetalle>(`/comprobantes/${encodeURIComponent(id)}`).catch(
    noEncontrado,
  );
  const numero = numeroComprobante(c);
  const gestiona = puede(usuario, "ventas", "gestionar");
  const corregible = gestiona && c.estado === "ACEPTADO" && !c.modifica && !c.anulado;
  const porAcreditar = Number(c.porAcreditar);
  const acreditado = c.notas
    .filter((n) => n.estado !== "RECHAZADO")
    .reduce((suma, n) => suma + Number(n.total), 0);
  const queda = Number(c.total) - acreditado;
  return (
    <>
      <Titulo
        accion={
          <div className="flex flex-wrap gap-3">
            <EnviarPdf ruta={`/facturacion/${c.id}/pdf`} nombre={`${numero}.pdf`} />
            <a href={`/facturacion/${c.id}/pdf`} target="_blank" className={claseBoton()}>
              Imprimir
            </a>
          </div>
        }
      >
        {TIPOS_COMPROBANTE[c.tipo]} {numero}
      </Titulo>
      {c.modo === "PRUEBA" && <AvisoPrueba />}
      <div className="grid items-start gap-6 lg:grid-cols-[2fr_3fr]">
        <Panel>
          <p className="mb-4">
            <EstadoComprobante {...c} />
            {c.mensaje && <span className="mt-1 block text-sm text-tenue">{c.mensaje}</span>}
          </p>
          <dl className="flex flex-col gap-3 [&_dt]:text-sm [&_dt]:text-tenue">
            <div>
              <dt>Cliente</dt>
              <dd>
                {c.clienteNombre}
                <span className="block">{documentoCliente(c)}</span>
                {c.clienteDireccion}
              </dd>
            </div>
            <div>
              <dt>Emitido</dt>
              <dd>
                {fechaHora(c.emitidoEn)}, por {c.usuario.nombre}
              </dd>
            </div>
            <div>
              <dt>Venta</dt>
              <dd>
                <Link href={`/ventas/${c.ventaId}`} className={claseEnlace}>
                  {numeroVenta(c.venta.numero)}
                </Link>
              </dd>
            </div>
            {c.modifica && c.motivo && (
              <div>
                <dt>Corrige</dt>
                <dd>
                  <Link href={`/facturacion/${c.modifica.id}`} className={claseEnlace}>
                    {numeroComprobante(c.modifica)}
                  </Link>
                  <span className="block">{MOTIVOS_NOTA[c.motivo]}</span>
                </dd>
              </div>
            )}
          </dl>
          {gestiona && c.estado === "PENDIENTE" && (
            <div className="mt-5">
              <p className="mb-3 text-sm text-tenue">
                El sistema lo vuelve a enviar solo
                {c.proximoIntento && `; el próximo intento es ${fechaHora(c.proximoIntento)}`}.
              </p>
              <Formulario
                accion={reintentarEnvio.bind(null, c.id)}
                enviar="Enviar ahora"
                variante="secundario"
              />
            </div>
          )}
        </Panel>
        <LineasComprobante {...c} />
      </div>

      {c.notas.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">Notas de crédito</h2>
          <TablaComprobantes comprobantes={c.notas} />
        </section>
      )}
      {c.estado === "RECHAZADO" && !c.modifica && gestiona && (
        <p className="mt-6">
          Este comprobante no vale.{" "}
          <Link href={`/facturacion/nuevo?ventaId=${c.ventaId}`} className={claseEnlace}>
            Emitir otro con los datos corregidos
          </Link>
        </p>
      )}
      {c.anulado && gestiona && (
        <p className="mt-6">
          <Link href={`/facturacion/nuevo?ventaId=${c.ventaId}`} className={claseEnlace}>
            Emitir un nuevo comprobante de la venta
          </Link>
        </p>
      )}

      {corregible && (
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
          {porAcreditar > 0 && (
            <Panel titulo="Falta la nota de crédito de una devolución">
              <p className="mb-4">
                En la venta se devolvieron productos después de emitir este comprobante. La nota
                será por {soles(porAcreditar)}.
              </p>
              <Formulario
                accion={emitirNota.bind(null, c.id, false)}
                enviar="Emitir nota de crédito"
              />
            </Panel>
          )}
          {queda > 0 && porAcreditar < queda && (
            <Panel titulo="Corregir un error en los datos">
              <p className="mb-4">
                Se anula con una nota de crédito por {soles(queda)} y luego podrás emitir otro. La
                venta y los pagos no cambian.
              </p>
              <Formulario
                accion={emitirNota.bind(null, c.id, true)}
                enviar="Anular con nota de crédito"
                variante="secundario"
              />
            </Panel>
          )}
        </div>
      )}
    </>
  );
}

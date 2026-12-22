import Link from "next/link";
import type { ReactNode } from "react";
import { BarrasPorDia } from "@/componentes/barras";
import { Dato } from "@/componentes/dato";
import { claseEnlace, Etiqueta, Panel, Tabla, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { fechaDia, fechaHora } from "@/lib/fechas";
import { soles, textoMedida } from "@/lib/lunas";
import { MODULOS } from "@/lib/modulos";
import { ESTADOS_ORDEN, type Tablero } from "@/lib/reportes";
import type { Modulo } from "@/lib/tipos";
import { exigirUsuario } from "@/lib/usuario";

/** La página de un módulo, o nada si todavía no existe. */
const rutaDe = (modulo: Modulo) => MODULOS.find((m) => m.modulo === modulo && m.ruta)?.ruta;

const contar = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export default async function Inicio() {
  const usuario = await exigirUsuario();
  const { hoy, ventas, misVentas, caja, ordenes, stock, compras } = await api<Tablero>("/tablero");
  const delDia = ventas ?? misVentas;
  const reponer = stock && stock.lunas + stock.articulos;
  return (
    <>
      <Titulo>Hola, {usuario.nombre}</Titulo>
      <p className="-mt-4 mb-6 text-tenue">
        {usuario.sede.nombre}, {fechaDia(hoy)}
      </p>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {delDia && (
          <Dato
            nombre={ventas ? "Ventas de hoy" : "Tus ventas de hoy"}
            valor={soles(delDia.neto)}
            detalle={contar(delDia.ventas, "venta", "ventas")}
            ruta={ventas ? `/reportes?desde=${hoy}&hasta=${hoy}` : rutaDe("ventas")}
          />
        )}
        {ventas && (
          <>
            <Dato
              nombre="Cobrado hoy"
              valor={soles(ventas.cobrado)}
              detalle="Adelantos y saldos incluidos"
            />
            <Dato
              nombre="Por cobrar"
              valor={soles(ventas.porCobrar)}
              detalle={`En ${contar(ventas.deudores, "venta", "ventas")} con saldo`}
            />
          </>
        )}
        {caja && (
          <Dato
            nombre="Caja"
            valor={caja.abierta ? "Abierta" : "Cerrada"}
            detalle={
              caja.abierta
                ? `${caja.abierta.abiertaPor.nombre}, ${fechaHora(caja.abierta.abiertaEn)}`
                : "Ábrela para cobrar"
            }
            ruta={rutaDe("caja")}
          />
        )}
        {ordenes && (
          <>
            <Dato
              nombre="Órdenes en curso"
              valor={ordenes.pendientes}
              detalle={
                ordenes.atrasadas > 0 ? (
                  <Etiqueta tono="error">
                    {contar(ordenes.atrasadas, "atrasada", "atrasadas")}
                  </Etiqueta>
                ) : (
                  "Ninguna atrasada"
                )
              }
              ruta={rutaDe("ordenes")}
            />
            <Dato
              nombre="Listas para entregar"
              valor={ordenes.listas}
              detalle="Esperan al cliente"
              ruta={rutaDe("ordenes")}
            />
          </>
        )}
        {stock && (
          <Dato
            nombre="Por reponer"
            valor={reponer}
            detalle={`${contar(stock.lunas, "medida de luna", "medidas de lunas")}, ${contar(stock.articulos, "artículo", "artículos")}`}
            ruta="/inventario/alertas"
          />
        )}
        {compras && (
          <Dato
            nombre="Compras por llegar"
            valor={compras.porLlegar}
            detalle={
              compras.atrasadas > 0 ? (
                <Etiqueta tono="error">
                  {contar(compras.atrasadas, "atrasada", "atrasadas")}
                </Etiqueta>
              ) : (
                "Ninguna atrasada"
              )
            }
            ruta="/compras"
          />
        )}
      </div>

      {ventas && (
        <div className="mb-6">
          <Panel titulo="Últimos 14 días">
            <BarrasPorDia dias={ventas.porDia} />
          </Panel>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {ordenes && ordenes.proximas.length > 0 && (
          <Seccion titulo="Próximas entregas">
            <Tabla columnas={["Prometida", "Paciente", "Estado"]}>
              {ordenes.proximas.map((o) => {
                const { nombres, apellidos } = o.receta.paciente;
                const ruta = rutaDe("ordenes");
                return (
                  <tr key={o.id}>
                    <td className="whitespace-nowrap">
                      {fechaDia(o.fechaPrometida)}{" "}
                      {o.fechaPrometida.slice(0, 10) < hoy && (
                        <Etiqueta tono="error">Atrasada</Etiqueta>
                      )}
                    </td>
                    <td>
                      {ruta ? (
                        <Link href={`${ruta}/${o.id}`} className={claseEnlace}>
                          {nombres} {apellidos}
                        </Link>
                      ) : (
                        `${nombres} ${apellidos}`
                      )}
                    </td>
                    <td>{ESTADOS_ORDEN[o.estado]}</td>
                  </tr>
                );
              })}
            </Tabla>
          </Seccion>
        )}
        {stock && stock.primeras.length > 0 && (
          <Seccion titulo="Lunas por reponer">
            <Tabla columnas={["Luna", "Calidad", "Stock"]}>
              {stock.primeras.map((l) => (
                <tr key={l.id} className="tabular-nums">
                  <td className="whitespace-nowrap">
                    <Link
                      href={`/inventario/lunas/${l.id}`}
                      prefetch={false}
                      className={claseEnlace}
                    >
                      {textoMedida(l)}
                    </Link>
                  </td>
                  <td>{l.calidad.nombre}</td>
                  <td className="whitespace-nowrap">
                    {l.stockActual} de {l.stockMinimo}{" "}
                    {l.stockActual === 0 && <Etiqueta tono="error">Agotada</Etiqueta>}
                  </td>
                </tr>
              ))}
            </Tabla>
          </Seccion>
        )}
      </div>
    </>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">{titulo}</h2>
      {children}
    </section>
  );
}

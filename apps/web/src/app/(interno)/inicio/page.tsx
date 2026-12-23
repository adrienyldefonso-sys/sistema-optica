import Link from "next/link";
import type { ReactNode } from "react";
import { BarrasPorDia } from "@/componentes/barras";
import { Dato } from "@/componentes/dato";
import { Icono } from "@/componentes/iconos";
import { Tecla } from "@/componentes/tecla";
import { Boton, Campo, claseEnlace, Etiqueta, Panel, Tabla } from "@/componentes/ui";
import { ESTADOS_CITA, TONO_CITA } from "@/lib/agenda";
import { api } from "@/lib/api";
import { atajosDe } from "@/lib/atajos";
import type { AvisoDetalle } from "@/lib/avisos";
import { diaLargo, fechaDia, fechaHora, horaDe } from "@/lib/fechas";
import { type ResumenLunas, soles, textoMedida } from "@/lib/lunas";
import { ESTADOS_ORDEN, type Tablero } from "@/lib/reportes";
import { exigirUsuario, puede } from "@/lib/usuario";
import { TarjetasLunas } from "../inventario/resumen-lunas";

const contar = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** El día de cada rol: la API envía solo las secciones que le corresponden. */
export default async function Inicio() {
  const usuario = await exigirUsuario();
  const esClinico = puede(usuario, "clinica", "gestionar");
  const [tablero, resumen, avisos] = await Promise.all([
    api<Tablero>("/tablero"),
    api<ResumenLunas[]>("/inventario/resumen"),
    puede(usuario, "lunas", "gestionar")
      ? api<{ registros: AvisoDetalle[] }>("/inventario/avisos?pagina=1")
      : null,
  ]);
  const { hoy, ventas, stock, citas } = tablero;
  return (
    <div className="flex flex-col gap-8">
      <header className="rounded-xl bg-linear-to-r from-noche to-marca p-5 text-white md:p-6">
        <h1 className="text-2xl font-semibold tracking-tight">Hola, {usuario.nombre}</h1>
        <p className="mt-1 text-white/80">
          <span className="inline-block first-letter:uppercase">{diaLargo(hoy)}</span>.{" "}
          {usuario.sede.nombre}
        </p>
        <ul className="mt-5 grid grid-cols-2 gap-2 lg:grid-cols-4">
          {atajosDe((modulo, accion) => puede(usuario, modulo, accion)).map((a) => (
            <li key={a.tecla}>
              <Link
                href={a.ruta}
                className="flex h-full min-h-12 items-center gap-2.5 rounded-lg bg-white/10 px-3 py-2 font-medium transition-colors hover:bg-white/20"
              >
                <Icono nombre={a.icono} />
                <span className="flex-1 leading-tight">{a.nombre}</span>
                <Tecla enOscuro>{a.tecla}</Tecla>
              </Link>
            </li>
          ))}
        </ul>
      </header>

      {puede(usuario, "ventas", "gestionar") && !ventas && <Mostrador />}

      <Cifras {...tablero} />

      {ventas && (
        <Panel titulo="Últimos 14 días">
          <BarrasPorDia dias={ventas.porDia} />
        </Panel>
      )}

      <div className="grid items-start gap-8 xl:grid-cols-2">
        {citas && <Citas citas={citas} esClinico={esClinico} />}
        {avisos && <LunasVendidas registros={avisos.registros.slice(0, 5)} />}
        <Entregas {...tablero} />
        {stock && stock.primeras.length > 0 && (
          <Seccion titulo="Lunas por reponer" ruta="/inventario/alertas">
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

      {resumen.length > 0 && (
        <Seccion titulo="Lunas en stock" ruta="/inventario">
          <TarjetasLunas resumen={resumen} />
        </Seccion>
      )}
    </div>
  );
}

/** Las dos consultas de quien atiende: buscar al paciente y ver si hay sus lunas. */
function Mostrador() {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel titulo="Buscar paciente">
        <form role="search" action="/pacientes" className="flex items-end gap-3">
          <div className="flex-1">
            <Campo
              etiqueta="Documento, nombre o teléfono"
              name="buscar"
              type="search"
              maxLength={100}
              autoComplete="off"
              required
            />
          </div>
          <Boton type="submit">Buscar</Boton>
        </form>
      </Panel>
      <Panel titulo="¿Hay lunas para esta receta?">
        <form
          role="search"
          action="/inventario/disponibilidad"
          className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[repeat(4,1fr)_auto]"
        >
          {(["od", "oi"] as const).flatMap((ojo) => [
            <Campo
              key={`${ojo}Esfera`}
              etiqueta={`${ojo.toUpperCase()} esfera`}
              name={`${ojo}Esfera`}
              type="number"
              step="0.25"
              min={-30}
              max={30}
              required
            />,
            <Campo
              key={`${ojo}Cilindro`}
              etiqueta={`${ojo.toUpperCase()} cilindro`}
              name={`${ojo}Cilindro`}
              type="number"
              step="0.25"
              min={-10}
              max={10}
              placeholder="0.00"
            />,
          ])}
          <input type="hidden" name="tipoVision" value="MONOFOCAL" />
          <Boton type="submit" className="col-span-2 sm:col-span-1">
            Consultar
          </Boton>
        </form>
      </Panel>
    </div>
  );
}

function Cifras({ hoy, ventas, misVentas, caja, ordenes, stock, compras }: Tablero) {
  const delDia = ventas ?? misVentas;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {delDia && (
        <Dato
          nombre={ventas ? "Ventas de hoy" : "Tus ventas de hoy"}
          valor={soles(delDia.neto)}
          detalle={contar(delDia.ventas, "venta", "ventas")}
          ruta={ventas ? `/reportes?desde=${hoy}&hasta=${hoy}` : "/ventas"}
          icono="ventas"
        />
      )}
      {ventas && (
        <>
          <Dato
            nombre="Cobrado hoy"
            valor={soles(ventas.cobrado)}
            detalle="Adelantos y saldos incluidos"
            icono="facturacion"
          />
          <Dato
            nombre="Por cobrar"
            valor={soles(ventas.porCobrar)}
            detalle={`En ${contar(ventas.deudores, "venta", "ventas")} con saldo`}
            ruta="/ventas/por-cobrar"
            icono="reportes"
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
          ruta="/caja"
          icono="caja"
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
            ruta="/ordenes"
            icono="ordenes"
          />
          <Dato
            nombre="Listas para entregar"
            valor={ordenes.listas}
            detalle="Esperan al cliente"
            ruta="/ordenes"
            icono="recordatorios"
          />
        </>
      )}
      {stock && (
        <Dato
          nombre="Por reponer"
          valor={stock.lunas + stock.articulos}
          detalle={`${contar(stock.lunas, "medida de luna", "medidas de lunas")}, ${contar(stock.articulos, "artículo", "artículos")}`}
          ruta="/inventario/alertas"
          icono="inventario"
        />
      )}
      {compras && (
        <Dato
          nombre="Compras por llegar"
          valor={compras.porLlegar}
          detalle={
            compras.atrasadas > 0 ? (
              <Etiqueta tono="error">{contar(compras.atrasadas, "atrasada", "atrasadas")}</Etiqueta>
            ) : (
              "Ninguna atrasada"
            )
          }
          ruta="/compras"
          icono="compras"
        />
      )}
    </div>
  );
}

function Citas({
  citas,
  esClinico,
}: {
  citas: NonNullable<Tablero["citas"]>;
  esClinico: boolean;
}) {
  return (
    <Seccion titulo={esClinico ? "Tus citas de hoy" : "Citas de hoy"} ruta="/agenda">
      {citas.length === 0 ? (
        <Vacio>Hoy no hay citas.</Vacio>
      ) : (
        <Tabla columnas={["Hora", "Paciente", "Estado"]}>
          {citas.map((c) => (
            <tr key={c.id}>
              <td className="whitespace-nowrap tabular-nums">{horaDe(c.inicio)}</td>
              <td>
                <Link href={`/agenda/${c.id}`} className={claseEnlace}>
                  {c.nombre}
                </Link>
                <span className="block text-sm text-tenue">
                  {[c.motivo, !esClinico && c.optometrista.nombre].filter(Boolean).join(" · ")}
                </span>
                {esClinico && c.pacienteId && c.estado === "CONFIRMADA" && (
                  <Link href={`/pacientes/${c.pacienteId}`} className={`${claseEnlace} text-sm`}>
                    Abrir su historial
                  </Link>
                )}
              </td>
              <td>
                <Etiqueta tono={TONO_CITA[c.estado]}>{ESTADOS_CITA[c.estado]}</Etiqueta>
              </td>
            </tr>
          ))}
        </Tabla>
      )}
    </Seccion>
  );
}

function LunasVendidas({ registros }: { registros: AvisoDetalle[] }) {
  return (
    <Seccion titulo="Últimas lunas vendidas" ruta="/inventario/avisos">
      {registros.length === 0 ? (
        <Vacio>Todavía no se han vendido lunas.</Vacio>
      ) : (
        <Tabla columnas={["Lunas", "Medidas", "Quedan"]}>
          {registros.map((a) => (
            <tr key={a.id}>
              <td>
                {a.lunas.length === 2 ? "1 par" : "1 luna"} {a.nuevo && <Etiqueta tono="alerta">Nueva</Etiqueta>}{" "}
                {a.anulada && <Etiqueta tono="error">Anulada</Etiqueta>}
                <span className="block text-sm text-tenue">
                  {a.calidad} · {a.vendedor}
                </span>
              </td>
              <td className="whitespace-nowrap tabular-nums">
                {a.lunas.map((l) => (
                  <span key={l.ojo} className="block">
                    {l.ojo} {textoMedida(l)}
                  </span>
                ))}
              </td>
              <td className="tabular-nums">
                {a.lunas.map((l) => (
                  <span key={l.ojo} className="block">
                    {l.origen === "STOCK" ? l.quedan : "Laboratorio"}
                  </span>
                ))}
              </td>
            </tr>
          ))}
        </Tabla>
      )}
    </Seccion>
  );
}

function Entregas({ hoy, ordenes }: Tablero) {
  if (!ordenes || ordenes.proximas.length === 0) return null;
  return (
    <Seccion titulo="Próximas entregas" ruta="/ordenes">
      <Tabla columnas={["Prometida", "Paciente", "Estado"]}>
        {ordenes.proximas.map((o) => {
          const { nombres, apellidos } = o.receta.paciente;
          return (
            <tr key={o.id}>
              <td className="whitespace-nowrap">
                {fechaDia(o.fechaPrometida)}{" "}
                {o.fechaPrometida.slice(0, 10) < hoy && <Etiqueta tono="error">Atrasada</Etiqueta>}
              </td>
              <td>
                <Link href={`/ordenes/${o.id}`} className={claseEnlace}>
                  {nombres} {apellidos}
                </Link>
              </td>
              <td>{ESTADOS_ORDEN[o.estado]}</td>
            </tr>
          );
        })}
      </Tabla>
    </Seccion>
  );
}

function Seccion({
  titulo,
  ruta,
  children,
}: {
  titulo: string;
  ruta: string;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold">{titulo}</h2>
        <Link href={ruta} className={`${claseEnlace} text-sm`}>
          Ver todo
        </Link>
      </div>
      {children}
    </section>
  );
}

function Vacio({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-linea bg-white px-4 py-6 text-tenue">{children}</p>
  );
}

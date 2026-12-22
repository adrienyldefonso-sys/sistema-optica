import Link from "next/link";
import { EnviarPdf } from "@/componentes/enviar-pdf";
import { Formulario } from "@/componentes/formulario";
import {
  AreaTexto,
  Aviso,
  Campo,
  claseBoton,
  claseEnlace,
  Etiqueta,
  Panel,
  Seleccion,
  Tabla,
  Titulo,
} from "@/componentes/ui";
import { api } from "@/lib/api";
import { BASES, dioptrias, ESTADOS_ORDEN, nombreCompleto } from "@/lib/clinica";
import { fechaDia, fechaHora, diaDe } from "@/lib/fechas";
import { soles, TIPOS_VISION } from "@/lib/lunas";
import { noEncontrado } from "@/lib/paginas";
import { exigirPermiso, puede } from "@/lib/usuario";
import {
  numeroVenta,
  type EstadoOrden,
  type Laboratorio,
  type Orden,
} from "@/lib/ventas";
import { cambiarEstado, editarOrden, guardarCostos } from "../acciones";
import { FechaPrometida } from "../fecha-prometida";

const mm = (valor: string | null) => (valor === null ? "—" : `${Number(valor)} mm`);

const FLUJO: EstadoOrden[] = [
  "REGISTRADA",
  "EN_LABORATORIO",
  "EN_MONTAJE",
  "CONTROL_CALIDAD",
  "LISTA",
  "ENTREGADA",
];

const AVANZAR: Partial<Record<EstadoOrden, string>> = {
  EN_LABORATORIO: "Enviar al laboratorio",
  EN_MONTAJE: "Empezar el montaje",
  CONTROL_CALIDAD: "Pasar a control de calidad",
  LISTA: "Marcar como lista",
  ENTREGADA: "Entregar al cliente",
};

export default async function VerOrden({ params }: PageProps<"/ordenes/[id]">) {
  const { id } = await params;
  const usuario = await exigirPermiso("ordenes");
  const ruta = `/ordenes/${encodeURIComponent(id)}`;
  const orden = await api<Orden>(ruta).catch(noEncontrado);
  const deLaboratorio = orden.lunas.filter((l) => l.origen === "LABORATORIO");
  const gestiona = puede(usuario, "ordenes", "gestionar");
  const veCostos =
    puede(usuario, "inventario", "gestionar") && !orden.garantia && deLaboratorio.length > 0;
  const [laboratorios, costos] = await Promise.all([
    api<Laboratorio[]>("/ordenes/laboratorios"),
    veCostos ? api<{ lineaId: string; costoUnitario: string | null }[]>(`${ruta}/costos`) : [],
  ]);
  const { venta, receta } = orden;
  const abierta = orden.estado !== "ENTREGADA" && orden.estado !== "ANULADA";
  const saldo = Number(venta.saldo ?? 0);
  const prisma = (["od", "oi"] as const).flatMap((ojo) => {
    const base = receta[`${ojo}Base`];
    return base
      ? [
          `${ojo.toUpperCase()} ${Number(receta[`${ojo}Prisma`])} base ${BASES[base].toLowerCase()}`,
        ]
      : [];
  });
  const datos = [
    ["Montura", venta.lineas.map((l) => l.descripcion).join("; ") || venta.monturaPropia || "—"],
    ["DIP de lejos", mm(receta.dipLejos)],
    ["DIP de cerca", mm(receta.dipCerca)],
    ["Altura de montaje", mm(receta.alturaMontaje)],
    ...(prisma.length > 0 ? [["Prisma", prisma.join(", ")]] : []),
  ];
  return (
    <>
      <Titulo
        accion={
          <div className="flex flex-wrap gap-3">
            <EnviarPdf ruta={`/ordenes/${orden.id}/pdf`} nombre={`orden-${orden.codigo}.pdf`} />
            <a
              href={`/ordenes/${orden.id}/pdf`}
              target="_blank"
              className={claseBoton("secundario")}
            >
              Imprimir para el taller
            </a>
          </div>
        }
      >
        Orden {orden.codigo} {orden.garantia && <Etiqueta>Garantía</Etiqueta>}
      </Titulo>
      <p className="-mt-3 mb-6 text-tenue">
        <Link href={`/pacientes/${venta.paciente.id}`} className={claseEnlace}>
          {nombreCompleto(venta.paciente)}
        </Link>
        {venta.paciente.telefono && (
          <>
            ,{" "}
            <a href={`tel:${venta.paciente.telefono}`} className={claseEnlace}>
              {venta.paciente.telefono}
            </a>
          </>
        )}
        .{" "}
        {puede(usuario, "ventas") ? (
          <Link href={`/ventas/${venta.id}`} className={claseEnlace}>
            Venta {numeroVenta(venta.numero)}
          </Link>
        ) : (
          `Venta ${numeroVenta(venta.numero)}`
        )}
        .{" "}
        <Link href={`/recetas/${receta.id}`} className={claseEnlace}>
          Ver la receta
        </Link>
      </p>
      <div className="flex flex-col gap-6">
        <Panel>
          {orden.estado === "ANULADA" ? (
            <Aviso tipo="error">Esta orden está anulada.</Aviso>
          ) : (
            <ol className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {FLUJO.map((estado, i) => {
                const actual = FLUJO.indexOf(orden.estado);
                return (
                  <li
                    key={estado}
                    aria-current={i === actual ? "step" : undefined}
                    className={`border-t-4 pt-2 text-sm ${
                      i === actual
                        ? "border-marca font-semibold"
                        : i < actual
                          ? "border-marca text-tenue"
                          : "border-linea text-tenue"
                    }`}
                  >
                    {ESTADOS_ORDEN[estado]}
                  </li>
                );
              })}
            </ol>
          )}
          <p className="mt-4">
            {orden.fechaEntrega ? (
              `Entregada el ${fechaDia(diaDe(orden.fechaEntrega))}.`
            ) : (
              <>
                Prometida para el <FechaPrometida orden={orden} />
              </>
            )}
          </p>
          {abierta && saldo > 0 && (
            <p className="mt-2">
              <Etiqueta tono="alerta">Falta cobrar {soles(saldo)}</Etiqueta>{" "}
              <Link href={`/ventas/${venta.id}`} className={claseEnlace}>
                Cobrar
              </Link>
            </p>
          )}
          {gestiona && orden.siguientes.length > 0 && (
            <div className="mt-5 flex flex-wrap items-start gap-6">
              {orden.siguientes.map((estado, i) => (
                <Formulario
                  // La clave quita el mensaje del paso anterior.
                  key={`${orden.estado}-${estado}`}
                  accion={cambiarEstado.bind(null, orden.id, estado)}
                  enviar={
                    FLUJO.indexOf(estado) < FLUJO.indexOf(orden.estado)
                      ? `Regresar a «${ESTADOS_ORDEN[estado]}»`
                      : (AVANZAR[estado] ?? ESTADOS_ORDEN[estado])
                  }
                  variante={i === 0 ? "primario" : "secundario"}
                >
                  {FLUJO.indexOf(estado) < FLUJO.indexOf(orden.estado) && (
                    <Campo etiqueta="Qué pasó" name="nota" maxLength={200} required />
                  )}
                </Formulario>
              ))}
            </div>
          )}
        </Panel>
        <Tabla columnas={["Ojo", "Luna", "Esfera", "Cilindro", "Eje", "Adición", "De dónde"]}>
          {orden.lunas.map(({ id: lunaId, origen, linea }) => (
            <tr key={lunaId} className="tabular-nums">
              <td>{linea.ojo}</td>
              <td>
                {linea.calidad.nombre}, {TIPOS_VISION[linea.tipoVision].toLowerCase()}
              </td>
              <td>{dioptrias(linea.esfera)}</td>
              <td>{dioptrias(linea.cilindro)}</td>
              <td>{linea.eje === null ? "—" : `${linea.eje}°`}</td>
              <td>{dioptrias(linea.adicion)}</td>
              <td>
                {origen === "STOCK" ? (
                  <Etiqueta tono="exito">Stock</Etiqueta>
                ) : (
                  <Etiqueta tono="alerta">Laboratorio</Etiqueta>
                )}
              </td>
            </tr>
          ))}
        </Tabla>
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Panel titulo="Montaje">
            <dl className="flex flex-col gap-3">
              {datos.map(([nombre, valor]) => (
                <div key={nombre}>
                  <dt className="text-sm text-tenue">{nombre}</dt>
                  <dd className="break-words">{valor}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <Panel titulo="Entrega e indicaciones">
            {gestiona && abierta ? (
              <Formulario
                accion={editarOrden.bind(null, orden.id)}
                enviar="Guardar cambios"
                variante="secundario"
              >
                <Campo
                  etiqueta="Fecha prometida"
                  name="fechaPrometida"
                  type="date"
                  defaultValue={orden.fechaPrometida.slice(0, 10)}
                  required
                />
                <Seleccion
                  etiqueta="Laboratorio"
                  name="laboratorioId"
                  vacio="Sin laboratorio"
                  opciones={laboratorios.map((l) => [l.id, l.razonSocial])}
                  defaultValue={orden.laboratorio?.id ?? ""}
                />
                <AreaTexto
                  etiqueta="Indicaciones"
                  name="observaciones"
                  defaultValue={orden.observaciones ?? ""}
                  maxLength={500}
                />
              </Formulario>
            ) : (
              <p className="break-words">
                {[orden.laboratorio?.razonSocial, orden.observaciones]
                  .filter(Boolean)
                  .join(". ") || "Sin indicaciones."}
              </p>
            )}
          </Panel>
          {veCostos && (
            <Panel titulo="Costo del laboratorio">
              <Formulario
                accion={guardarCostos.bind(null, orden.id)}
                enviar="Guardar costo"
                variante="secundario"
              >
                {deLaboratorio.map(({ linea }) => (
                  <Campo
                    key={linea.id}
                    etiqueta={`Luna ${linea.ojo} (S/)`}
                    name={`costo:${linea.id}`}
                    type="number"
                    step="0.01"
                    min={0}
                    defaultValue={costos.find((c) => c.lineaId === linea.id)?.costoUnitario ?? ""}
                    required
                  />
                ))}
              </Formulario>
            </Panel>
          )}
          <Panel titulo="Seguimiento">
            <ol className="flex flex-col gap-3">
              {orden.eventos.map((e) => (
                <li key={e.id}>
                  <span className="font-medium">{ESTADOS_ORDEN[e.estado]}</span>
                  {e.nota && `: ${e.nota}`}
                  <span className="block text-sm text-tenue">
                    {fechaHora(e.fecha)}, {e.usuario.nombre}
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </>
  );
}

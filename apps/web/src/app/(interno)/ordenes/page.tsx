import Link from "next/link";
import { Paginacion } from "@/componentes/paginacion";
import { Buscador, claseEnlace, Etiqueta, Tabla, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { ESTADOS_ORDEN, nombreCompleto } from "@/lib/clinica";
import { leerBusqueda } from "@/lib/paginas";
import { exigirPermiso } from "@/lib/usuario";
import type { EstadoOrden, PaginaOrdenes } from "@/lib/ventas";
import { FechaPrometida } from "./fecha-prometida";

export default async function Ordenes({ searchParams }: PageProps<"/ordenes">) {
  const parametros = await searchParams;
  const { texto, pagina } = await leerBusqueda(searchParams);
  await exigirPermiso("ordenes");
  const estado =
    typeof parametros.estado === "string" && parametros.estado in ESTADOS_ORDEN
      ? (parametros.estado as EstadoOrden)
      : null;
  const atrasadas = parametros.atrasadas === "true";
  const filtro = {
    ...(texto && { buscar: texto }),
    ...(estado && { estado }),
    ...(atrasadas && { atrasadas: "true" }),
  };
  const { ordenes, total, paginas, resumen } = await api<PaginaOrdenes>(
    `/ordenes?${new URLSearchParams({ ...filtro, pagina: String(pagina) })}`,
  );
  const pendientes = Object.entries(resumen.porEstado).reduce(
    (suma, [e, n]) => (e === "ENTREGADA" || e === "ANULADA" ? suma : suma + n),
    0,
  );
  const filtros = [
    { nombre: "Por entregar", ruta: "/ordenes", cuantas: pendientes, activo: !estado && !atrasadas },
    {
      nombre: "Atrasadas",
      ruta: "/ordenes?atrasadas=true",
      cuantas: resumen.atrasadas,
      activo: atrasadas,
      alerta: resumen.atrasadas > 0,
    },
    ...Object.entries(ESTADOS_ORDEN).map(([valor, nombre]) => ({
      nombre,
      ruta: `/ordenes?estado=${valor}`,
      cuantas: resumen.porEstado[valor as EstadoOrden] ?? 0,
      activo: estado === valor,
    })),
  ];
  return (
    <>
      <Titulo>Órdenes de trabajo</Titulo>
      <Buscador etiqueta="Código de la orden o paciente" valor={texto} />
      <nav aria-label="Estado" className="mb-6 flex flex-wrap gap-2">
        {filtros.map((f) => {
          const activo = f.activo && !texto;
          return (
            <Link
              key={f.ruta}
              href={f.ruta}
              aria-current={activo ? "page" : undefined}
              className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-3 ${
                activo ? "border-marca bg-marca text-white" : "border-linea bg-white"
              }`}
            >
              {f.nombre}
              <span
                className={`tabular-nums ${activo ? "" : f.alerta ? "font-semibold text-error" : "text-tenue"}`}
              >
                {f.cuantas}
              </span>
            </Link>
          );
        })}
      </nav>
      {ordenes.length === 0 ? (
        <p className="text-tenue">
          {texto
            ? `Ninguna orden coincide con «${texto}».`
            : atrasadas
              ? "No hay órdenes atrasadas."
              : estado
                ? "No hay órdenes en este estado."
                : "No hay trabajos por entregar. Las órdenes se crean al confirmar una venta con lunas."}
        </p>
      ) : (
        <>
          <Tabla columnas={["Orden", "Paciente", "Estado", "Prometida", "Laboratorio"]}>
            {ordenes.map((o) => (
              <tr key={o.id}>
                <td className="whitespace-nowrap">
                  <Link href={`/ordenes/${o.id}`} className={claseEnlace}>
                    {o.codigo}
                  </Link>{" "}
                  {o.garantia && <Etiqueta>Garantía</Etiqueta>}
                </td>
                <td>{nombreCompleto(o.venta.paciente)}</td>
                <td>
                  <Etiqueta tono={o.estado === "LISTA" ? "exito" : "neutro"}>
                    {ESTADOS_ORDEN[o.estado]}
                  </Etiqueta>
                </td>
                <td>
                  <FechaPrometida orden={o} />
                </td>
                <td>
                  {o.laboratorio?.razonSocial ??
                    (o.lunas.some((l) => l.origen === "LABORATORIO") ? "Por definir" : "—")}
                </td>
              </tr>
            ))}
          </Tabla>
          <Paginacion
            {...{ pagina, paginas, total }}
            nombre={["orden", "órdenes"]}
            anterior="Anterior"
            siguiente="Siguiente"
            irA={(n) => `/ordenes?${new URLSearchParams({ ...filtro, pagina: String(n) })}`}
          />
        </>
      )}
    </>
  );
}

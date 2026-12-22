import Link from "next/link";
import { redirect } from "next/navigation";
import { Aviso, claseBoton, claseEnlace, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import type { CompraDetalle, Sugerencia } from "@/lib/compras";
import { claveMedida, ejes, textoMedida } from "@/lib/lunas";
import { noEncontrado } from "@/lib/paginas";
import { exigirPermiso } from "@/lib/usuario";
import { leerSeleccion, SelectorLuna, SinCalidades } from "../../../inventario/seleccion";
import { ponerLunas } from "../../acciones";
import { FormularioLunas } from "./formulario-lunas";

export default async function LunasDeCompra({
  params,
  searchParams,
}: PageProps<"/compras/[id]/lunas">) {
  const [{ id }, parametros] = await Promise.all([params, searchParams]);
  await exigirPermiso("compras", "gestionar");
  const [compra, { calidades, calidad, tipoVision }] = await Promise.all([
    api<CompraDetalle>(`/compras/${encodeURIComponent(id)}`).catch(noEncontrado),
    leerSeleccion(parametros, { soloActivas: true }),
  ]);
  if (compra.estado !== "BORRADOR") redirect(`/compras/${compra.id}`);
  if (!calidad) return <SinCalidades />;

  const producto = new URLSearchParams({ calidadId: calidad.id, tipoVision });
  const sugerencias = await api<Sugerencia[]>(`/compras/sugerencias?${producto}`);
  const pedidas = compra.lineas.flatMap(({ lunaVariante: luna, ...linea }) =>
    luna?.calidadId === calidad.id && luna.tipoVision === tipoVision ? { ...linea, luna } : [],
  );
  const sugerir = parametros.sugerir === "1";
  const lineas = [
    ...(sugerir ? sugerencias.map((s) => ({ medida: s, cantidad: s.cantidad })) : []),
    // Lo ya escrito en la orden vale más que la sugerencia.
    ...pedidas.map((l) => ({ medida: l.luna, cantidad: l.cantidad })),
  ];
  const costo =
    pedidas.at(0)?.costoUnitario ??
    sugerencias.map((s) => Number(s.costoPromedio)).find((c) => c > 0)?.toFixed(2);

  return (
    <>
      <Titulo>Lunas para la orden N.º {compra.numero}</Titulo>
      <p className="-mt-4 mb-6">
        <Link href={`/compras/${compra.id}`} className={claseEnlace}>
          Volver a la orden de {compra.proveedor.razonSocial}
        </Link>
      </p>
      <SelectorLuna calidades={calidades} calidadId={calidad.id} tipoVision={tipoVision} />
      {sugerencias.length > 0 && !sugerir && (
        <p className="mb-6 flex flex-wrap items-center gap-3">
          {sugerencias.length === 1
            ? "Hay 1 medida en su stock mínimo o por debajo."
            : `Hay ${sugerencias.length} medidas en su stock mínimo o por debajo.`}
          <Link
            href={`/compras/${compra.id}/lunas?${producto}&sugerir=1`}
            className={claseBoton("secundario")}
          >
            Llenar con lo que falta
          </Link>
        </p>
      )}
      {sugerir && sugerencias.length > 0 && (
        <div className="mb-6">
          <Aviso tipo="exito">
            Se {sugerencias.length === 1 ? "llenó 1 medida" : `llenaron ${sugerencias.length} medidas`}{" "}
            con {sugerencias.reduce((suma, s) => suma + s.cantidad, 0)} unidades, para quedar con el
            doble del mínimo: {sugerencias.slice(0, 12).map(textoMedida).join(" · ")}
            {sugerencias.length > 12 && " y otras"}. Corrige lo que quieras y guarda.
          </Aviso>
        </div>
      )}
      <p className="mb-4">
        Escribe cuántas unidades de <strong>{calidad.nombre}</strong> pedirás en cada medida. Se
        cuentan por luna, no por par.
      </p>
      <FormularioLunas
        key={`${calidad.id}-${tipoVision}-${sugerir}`}
        accion={ponerLunas.bind(null, compra.id, { calidadId: calidad.id, tipoVision })}
        {...ejes(
          calidad,
          lineas.map((l) => l.medida),
        )}
        cantidades={Object.fromEntries(
          lineas.map((l) => [`m:${claveMedida(l.medida)}`, String(l.cantidad)]),
        )}
        costo={costo}
      />
    </>
  );
}

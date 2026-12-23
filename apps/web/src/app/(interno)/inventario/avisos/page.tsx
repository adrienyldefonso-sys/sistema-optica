import Link from "next/link";
import { Formulario } from "@/componentes/formulario";
import { Paginacion } from "@/componentes/paginacion";
import { claseEnlace, Etiqueta, Tabla, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import type { AvisoDetalle } from "@/lib/avisos";
import { fechaHora } from "@/lib/fechas";
import { textoMedida, TIPOS_VISION } from "@/lib/lunas";
import { exigirPermiso, puede } from "@/lib/usuario";
import { marcarAvisosVistos } from "../acciones";

export default async function Avisos({ searchParams }: PageProps<"/inventario/avisos">) {
  const parametros = await searchParams;
  const usuario = await exigirPermiso("lunas", "gestionar");
  const pagina = Math.max(1, Math.trunc(Number(parametros.pagina)) || 1);
  const { registros, total, paginas } = await api<{
    registros: AvisoDetalle[];
    total: number;
    paginas: number;
  }>(`/inventario/avisos?pagina=${pagina}`);
  const verVenta = puede(usuario, "ventas");
  const hayNuevos = pagina === 1 && registros.some((r) => r.nuevo);

  return (
    <>
      <Titulo
        accion={
          hayNuevos && (
            <Formulario
              accion={marcarAvisosVistos.bind(null, registros[0].fecha)}
              enviar="Marcar todo como visto"
              variante="secundario"
            />
          )
        }
      >
        Lunas vendidas
      </Titulo>
      {registros.length === 0 ? (
        <p className="text-tenue">Todavía no se han vendido lunas.</p>
      ) : (
        <Tabla columnas={["Fecha", "Lunas", "Medidas", "Quedan", "Venta"]}>
          {registros.map((r) => (
            <tr key={r.id} className={r.nuevo ? "bg-marca-suave" : undefined}>
              <td>
                <span className="whitespace-nowrap">{fechaHora(r.fecha)}</span>
                <span className="mt-1 flex flex-wrap gap-1">
                  {r.nuevo && <Etiqueta tono="alerta">Nueva</Etiqueta>}
                  {r.garantia && <Etiqueta>Garantía</Etiqueta>}
                  {r.anulada && <Etiqueta tono="error">Venta anulada</Etiqueta>}
                </span>
              </td>
              <td>
                <span className="font-medium">{r.lunas.length === 2 ? "1 par" : "1 unidad"}</span>
                <span className="block text-sm text-tenue">
                  {r.calidad} · {TIPOS_VISION[r.tipoVision]}
                </span>
              </td>
              <td className="whitespace-nowrap tabular-nums">
                {r.lunas.map((l) => (
                  <span key={l.ojo} className="block">
                    {l.ojo}{" "}
                    {l.lunaVarianteId ? (
                      <Link
                        href={`/inventario/lunas/${l.lunaVarianteId}`}
                        prefetch={false}
                        className={claseEnlace}
                      >
                        {textoMedida(l)}
                      </Link>
                    ) : (
                      textoMedida(l)
                    )}
                  </span>
                ))}
              </td>
              <td className="whitespace-nowrap tabular-nums">
                {r.lunas.map((l) => (
                  <span key={l.ojo} className="block">
                    {l.origen === "LABORATORIO" ? (
                      <span className="text-tenue">Del laboratorio</span>
                    ) : l.quedan === 0 ? (
                      <span className="font-medium text-error">0, agotada</span>
                    ) : (
                      l.quedan
                    )}
                  </span>
                ))}
              </td>
              <td>
                {verVenta ? (
                  <Link href={`/ventas/${r.venta.id}`} className={claseEnlace}>
                    {r.venta.numero}
                  </Link>
                ) : (
                  r.venta.numero
                )}
                <span className="block text-sm text-tenue">
                  {r.paciente && `${r.paciente.nombres} ${r.paciente.apellidos} · `}
                  Vendió {r.vendedor}
                </span>
              </td>
            </tr>
          ))}
        </Tabla>
      )}
      <Paginacion
        pagina={pagina}
        paginas={paginas}
        total={total}
        irA={(n) => `/inventario/avisos?pagina=${n}`}
      />
      <p className="mt-3 text-sm text-tenue">
        «Quedan» es el stock de ahora. Las lunas del laboratorio no salen del stock.
      </p>
    </>
  );
}

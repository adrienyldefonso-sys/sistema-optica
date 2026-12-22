import Link from "next/link";
import { Paginacion } from "@/componentes/paginacion";
import { claseEnlace, Etiqueta, Tabla, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { fechaHora } from "@/lib/fechas";
import { soles } from "@/lib/lunas";
import { leerBusqueda } from "@/lib/paginas";
import { exigirPermiso } from "@/lib/usuario";
import { sumar, type Caja } from "@/lib/ventas";

export default async function Cierres({ searchParams }: PageProps<"/caja/cierres">) {
  const { pagina } = await leerBusqueda(searchParams);
  await exigirPermiso("caja");
  const { cajas, total, paginas } = await api<{
    cajas: Caja[];
    total: number;
    paginas: number;
  }>(`/caja/cierres?pagina=${pagina}`);
  return (
    <>
      <Titulo>Cierres anteriores</Titulo>
      {cajas.length === 0 ? (
        <p className="text-tenue">Todavía no se ha cerrado ninguna caja.</p>
      ) : (
        <>
          <Tabla columnas={["Apertura", "Cierre", "Debía haber", "Se contó", "Diferencia"]}>
            {cajas.map((c) => {
              const diferencia = sumar([c.montoArqueo ?? 0, -Number(c.montoEsperado)]);
              return (
                <tr key={c.id}>
                  <td>
                    <Link href={`/caja/${c.id}`} className={claseEnlace}>
                      {fechaHora(c.abiertaEn)}
                    </Link>
                    <span className="block text-sm text-tenue">{c.abiertaPor.nombre}</span>
                  </td>
                  <td>
                    {c.cerradaEn && fechaHora(c.cerradaEn)}
                    <span className="block text-sm text-tenue">{c.cerradaPor?.nombre}</span>
                  </td>
                  <td className="tabular-nums">{soles(c.montoEsperado ?? 0)}</td>
                  <td className="tabular-nums">{soles(c.montoArqueo ?? 0)}</td>
                  <td className="tabular-nums">
                    {diferencia === 0 ? (
                      <Etiqueta tono="exito">Cuadró</Etiqueta>
                    ) : (
                      <Etiqueta tono="error">{soles(diferencia)}</Etiqueta>
                    )}
                  </td>
                </tr>
              );
            })}
          </Tabla>
          <Paginacion
            {...{ pagina, paginas, total }}
            nombre={["cierre", "cierres"]}
            irA={(n) => `/caja/cierres?pagina=${n}`}
          />
        </>
      )}
    </>
  );
}

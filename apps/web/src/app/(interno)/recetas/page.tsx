import Link from "next/link";
import { Paginacion } from "@/componentes/paginacion";
import { Buscador, claseEnlace, Etiqueta, Tabla, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { documento, type Receta, resumenOjo, TIPOS_VISION } from "@/lib/clinica";
import { fechaDia } from "@/lib/fechas";
import { leerBusqueda } from "@/lib/paginas";
import { exigirPermiso } from "@/lib/usuario";

export default async function Recetas({ searchParams }: PageProps<"/recetas">) {
  const { texto, pagina, consulta } = await leerBusqueda(searchParams);
  await exigirPermiso("clinica");
  const { recetas, total, paginas } = await api<{
    recetas: Receta[];
    total: number;
    paginas: number;
  }>(`/recetas?${consulta(pagina)}`);
  return (
    <>
      <Titulo>Recetas</Titulo>
      <Buscador etiqueta="Documento, nombre o teléfono del paciente" valor={texto} />
      {recetas.length === 0 ? (
        <p className="text-tenue">
          {texto ? `Ninguna receta coincide con «${texto}».` : "Aún no hay recetas."}
        </p>
      ) : (
        <>
          <Tabla columnas={["Fecha", "Paciente", "Graduación", "Tipo"]}>
            {recetas.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap">
                  <Link href={`/recetas/${r.id}`} className={claseEnlace}>
                    {fechaDia(r.fecha)}
                  </Link>
                </td>
                <td>
                  <Link href={`/pacientes/${r.paciente.id}`} className={claseEnlace}>
                    {r.paciente.apellidos}, {r.paciente.nombres}
                  </Link>
                  <span className="block text-sm text-tenue">{documento(r.paciente)}</span>
                </td>
                <td className="whitespace-nowrap tabular-nums">
                  <span className="block">OD {resumenOjo(r, "od")}</span>
                  <span className="block">OI {resumenOjo(r, "oi")}</span>
                </td>
                <td>
                  {TIPOS_VISION[r.tipoVision]}{" "}
                  {r.externa && <Etiqueta>Externa</Etiqueta>}
                </td>
              </tr>
            ))}
          </Tabla>
          <Paginacion
            {...{ pagina, paginas, total }}
            nombre={["receta", "recetas"]}
            irA={(n) => `/recetas?${consulta(n)}`}
          />
        </>
      )}
    </>
  );
}

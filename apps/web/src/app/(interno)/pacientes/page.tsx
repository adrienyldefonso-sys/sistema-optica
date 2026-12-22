import Link from "next/link";
import { Paginacion } from "@/componentes/paginacion";
import { Buscador, claseBoton, claseEnlace, Tabla, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { documento, type PacienteEnLista } from "@/lib/clinica";
import { edad } from "@/lib/fechas";
import { leerBusqueda } from "@/lib/paginas";
import { exigirPermiso, puede } from "@/lib/usuario";

export default async function Pacientes({ searchParams }: PageProps<"/pacientes">) {
  const { texto, pagina, consulta } = await leerBusqueda(searchParams);
  const usuario = await exigirPermiso("pacientes");
  const { pacientes, total, paginas } = await api<{
    pacientes: PacienteEnLista[];
    total: number;
    paginas: number;
  }>(`/pacientes?${consulta(pagina)}`);
  return (
    <>
      <Titulo
        accion={
          puede(usuario, "pacientes", "gestionar") && (
            <Link href="/pacientes/nuevo" className={claseBoton()}>
              Nuevo paciente
            </Link>
          )
        }
      >
        Pacientes
      </Titulo>
      <Buscador etiqueta="Documento, nombre o teléfono" valor={texto} />
      {pacientes.length === 0 ? (
        <p className="text-tenue">
          {texto ? `Ningún paciente coincide con «${texto}».` : "Aún no hay pacientes."}
        </p>
      ) : (
        <>
          <Tabla columnas={["Paciente", "Documento", "Edad", "Teléfono"]}>
            {pacientes.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link href={`/pacientes/${p.id}`} className={claseEnlace}>
                    {p.apellidos}, {p.nombres}
                  </Link>
                </td>
                <td className="whitespace-nowrap">{documento(p)}</td>
                <td>{p.fechaNacimiento ? edad(p.fechaNacimiento) : "—"}</td>
                <td>{p.telefono ?? "—"}</td>
              </tr>
            ))}
          </Tabla>
          <Paginacion
            {...{ pagina, paginas, total }}
            nombre={["paciente", "pacientes"]}
            anterior="Anterior"
            siguiente="Siguiente"
            irA={(n) => `/pacientes?${consulta(n)}`}
          />
        </>
      )}
    </>
  );
}

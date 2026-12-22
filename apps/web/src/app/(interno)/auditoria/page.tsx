import Link from "next/link";
import { Boton, Campo, claseBoton, Seleccion, Tabla, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { fechaHora } from "@/lib/fechas";
import { ACCIONES_AUDITORIA, type RegistroAuditoria, type Usuario } from "@/lib/tipos";
import { exigirPermiso } from "@/lib/usuario";

const FILTROS = ["usuarioId", "accion", "desde", "hasta"] as const;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

export default async function Auditoria({ searchParams }: PageProps<"/auditoria">) {
  const parametros = await searchParams;
  await exigirPermiso("auditoria");

  const filtros = Object.fromEntries(
    FILTROS.flatMap((nombre) => {
      const valor = parametros[nombre];
      return typeof valor === "string" && valor ? [[nombre, valor]] : [];
    }),
  ) as Partial<Record<(typeof FILTROS)[number], string>>;
  const pagina = Math.max(1, Math.trunc(Number(parametros.pagina)) || 1);

  const consulta = new URLSearchParams({ pagina: String(pagina) });
  if (filtros.usuarioId) consulta.set("usuarioId", filtros.usuarioId);
  if (filtros.accion) consulta.set("accion", filtros.accion);
  if (filtros.desde && FECHA.test(filtros.desde)) {
    consulta.set("desde", medianocheLima(filtros.desde).toISOString());
  }
  if (filtros.hasta && FECHA.test(filtros.hasta)) {
    // Incluye el día completo: hasta el comienzo del siguiente.
    const fin = medianocheLima(filtros.hasta).getTime() + 24 * 60 * 60 * 1000;
    consulta.set("hasta", new Date(fin).toISOString());
  }

  const [{ registros, total, paginas }, usuarios] = await Promise.all([
    api<{ registros: RegistroAuditoria[]; total: number; paginas: number }>(
      `/auditoria?${consulta}`,
    ),
    api<Usuario[]>("/usuarios"),
  ]);
  const nombres = new Map(usuarios.map((u) => [u.id, u.nombre]));
  const irA = (n: number) =>
    `/auditoria?${new URLSearchParams({ ...filtros, pagina: String(n) })}`;

  return (
    <>
      <Titulo>Auditoría</Titulo>
      <form className="mb-6 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Seleccion
          etiqueta="Usuario"
          name="usuarioId"
          vacio="Todos"
          opciones={usuarios.map((u) => [u.id, u.nombre])}
          defaultValue={filtros.usuarioId ?? ""}
        />
        <Seleccion
          etiqueta="Acción"
          name="accion"
          vacio="Todas"
          opciones={Object.entries(ACCIONES_AUDITORIA)}
          defaultValue={filtros.accion ?? ""}
        />
        <Campo etiqueta="Desde" name="desde" type="date" defaultValue={filtros.desde} />
        <Campo etiqueta="Hasta" name="hasta" type="date" defaultValue={filtros.hasta} />
        <Boton type="submit" variante="secundario">
          Filtrar
        </Boton>
      </form>

      {registros.length === 0 ? (
        <p className="text-tenue">No hay registros con estos filtros.</p>
      ) : (
        <Tabla columnas={["Fecha", "Quién", "Acción", "Sobre", "Detalle"]}>
          {registros.map((registro) => (
            <tr key={registro.id}>
              <td className="whitespace-nowrap">{fechaHora(registro.fecha)}</td>
              <td>{quien(registro)}</td>
              <td>{ACCIONES_AUDITORIA[registro.accion]}</td>
              <td>
                {registro.entidad}
                <span className="block text-sm text-tenue">
                  {nombres.get(registro.entidadId ?? "") ?? registro.entidadId?.slice(0, 8)}
                </span>
              </td>
              <td>
                <Detalle {...registro} />
              </td>
            </tr>
          ))}
        </Tabla>
      )}

      <nav aria-label="Páginas" className="mt-4 flex items-center gap-4">
        {pagina > 1 && (
          <Link href={irA(pagina - 1)} className={claseBoton("secundario")}>
            Más recientes
          </Link>
        )}
        <span className="text-sm text-tenue">
          Página {pagina} de {paginas}, {total} registros
        </span>
        {pagina < paginas && (
          <Link href={irA(pagina + 1)} className={claseBoton("secundario")}>
            Más antiguos
          </Link>
        )}
      </nav>
    </>
  );
}

/** Perú no cambia de hora: siempre es UTC-5. */
const medianocheLima = (dia: string) => new Date(`${dia}T00:00:00-05:00`);

function quien({ usuario, accion }: RegistroAuditoria) {
  if (usuario) return usuario.nombre;
  return accion === "INICIO_FALLIDO" ? "Correo desconocido" : "Sistema";
}

function Detalle({ antes, despues }: RegistroAuditoria) {
  const campos = Object.keys({ ...antes, ...despues });
  if (campos.length === 0) return null;
  return (
    <details>
      <summary className="cursor-pointer text-marca">
        {campos.length === 1 ? "1 dato" : `${campos.length} datos`}
      </summary>
      <dl className="mt-2 flex flex-col gap-1 text-sm">
        {campos.map((campo) => (
          <div key={campo} className="break-all">
            <dt className="inline font-medium">{campo}: </dt>
            <dd className="inline">
              {antes && <del className="text-tenue">{texto(antes[campo])}</del>}{" "}
              {despues && texto(despues[campo])}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

function texto(valor: unknown) {
  if (valor === null || valor === undefined || valor === "") return "(vacío)";
  return typeof valor === "object" ? JSON.stringify(valor) : String(valor);
}

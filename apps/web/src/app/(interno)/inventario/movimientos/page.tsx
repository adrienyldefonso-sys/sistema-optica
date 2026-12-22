import { Paginacion } from "@/componentes/paginacion";
import { Boton, Campo, Seleccion, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { ponerRango } from "@/lib/fechas";
import { TIPOS_MOVIMIENTO, type Calidad, type PaginaMovimientos } from "@/lib/lunas";
import { exigirPermiso, puede } from "@/lib/usuario";
import { TablaMovimientos } from "../tabla-movimientos";

const FILTROS = ["calidadId", "tipo", "desde", "hasta"] as const;

export default async function Movimientos({
  searchParams,
}: PageProps<"/inventario/movimientos">) {
  const parametros = await searchParams;
  const usuario = await exigirPermiso("inventario");
  const filtros = Object.fromEntries(
    FILTROS.flatMap((nombre) => {
      const valor = parametros[nombre];
      return typeof valor === "string" && valor ? [[nombre, valor]] : [];
    }),
  ) as Partial<Record<(typeof FILTROS)[number], string>>;
  const pagina = Math.max(1, Math.trunc(Number(parametros.pagina)) || 1);

  const consulta = new URLSearchParams({ pagina: String(pagina) });
  if (filtros.calidadId) consulta.set("calidadId", filtros.calidadId);
  if (filtros.tipo) consulta.set("tipo", filtros.tipo);
  ponerRango(consulta, filtros.desde, filtros.hasta);

  const [{ registros, total, paginas }, calidades] = await Promise.all([
    api<PaginaMovimientos>(`/inventario/movimientos?${consulta}`),
    api<Calidad[]>("/inventario/calidades"),
  ]);
  return (
    <>
      <Titulo>Movimientos</Titulo>
      <form className="mb-6 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Seleccion
          etiqueta="Calidad"
          name="calidadId"
          vacio="Todas"
          opciones={calidades.map((c) => [c.id, c.nombre])}
          defaultValue={filtros.calidadId ?? ""}
        />
        <Seleccion
          etiqueta="Movimiento"
          name="tipo"
          vacio="Todos"
          opciones={Object.entries(TIPOS_MOVIMIENTO)}
          defaultValue={filtros.tipo ?? ""}
        />
        <Campo etiqueta="Desde" name="desde" type="date" defaultValue={filtros.desde} />
        <Campo etiqueta="Hasta" name="hasta" type="date" defaultValue={filtros.hasta} />
        <Boton type="submit" variante="secundario">
          Filtrar
        </Boton>
      </form>
      {registros.length === 0 ? (
        <p className="text-tenue">No hay movimientos con estos filtros.</p>
      ) : (
        <TablaMovimientos
          movimientos={registros}
          conLuna
          conCosto={puede(usuario, "inventario", "gestionar")}
        />
      )}
      <Paginacion
        pagina={pagina}
        paginas={paginas}
        total={total}
        irA={(n) =>
          `/inventario/movimientos?${new URLSearchParams({ ...filtros, pagina: String(n) })}`
        }
      />
    </>
  );
}

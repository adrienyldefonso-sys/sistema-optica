import { Boton, Seleccion } from "@/componentes/ui";
import { api } from "@/lib/api";
import { TIPOS_VISION, type Calidad, type TipoVision } from "@/lib/lunas";

type Parametros = Record<string, string | string[] | undefined>;

/** Calidad y tipo elegidos en la URL; por defecto, la primera calidad en monofocal. */
export async function leerSeleccion(
  parametros: Parametros,
  { soloActivas = false }: { soloActivas?: boolean } = {},
) {
  const todas = await api<Calidad[]>("/inventario/calidades");
  const calidades = soloActivas ? todas.filter((c) => c.activa) : todas;
  const { calidadId, tipoVision } = parametros;
  return {
    calidades,
    calidad: calidades.find((c) => c.id === calidadId) ?? calidades.at(0),
    tipoVision:
      typeof tipoVision === "string" && tipoVision in TIPOS_VISION
        ? (tipoVision as TipoVision)
        : ("MONOFOCAL" as const),
  };
}

export function CamposLuna({
  calidades,
  calidadId,
  tipoVision,
}: {
  calidades: Calidad[];
  calidadId?: string;
  tipoVision?: string;
}) {
  return (
    <>
      <Seleccion
        etiqueta="Calidad"
        name="calidadId"
        opciones={calidades.map((c) => [c.id, c.activa ? c.nombre : `${c.nombre} (inactiva)`])}
        defaultValue={calidadId}
        required
      />
      <Seleccion
        etiqueta="Tipo"
        name="tipoVision"
        opciones={Object.entries(TIPOS_VISION)}
        defaultValue={tipoVision}
        required
      />
    </>
  );
}

export function SelectorLuna(props: Parameters<typeof CamposLuna>[0]) {
  return (
    <form className="mb-6 grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]">
      <CamposLuna {...props} />
      <Boton type="submit" variante="secundario">
        Ver
      </Boton>
    </form>
  );
}

export function SinCalidades() {
  return <p className="text-tenue">Todavía no hay calidades de luna activas.</p>;
}

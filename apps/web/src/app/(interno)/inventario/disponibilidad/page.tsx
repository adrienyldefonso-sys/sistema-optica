import { Aviso, Boton, Campo, Etiqueta, Panel, Seleccion, Titulo } from "@/componentes/ui";
import { api, ApiError } from "@/lib/api";
import { textoMedida, TIPOS_VISION, type Medida } from "@/lib/lunas";
import { exigirPermiso } from "@/lib/usuario";

const CAMPOS = ["tipoVision", "odEsfera", "odCilindro", "oiEsfera", "oiCilindro"] as const;

type Respuesta = {
  od: Medida;
  oi: Medida;
  calidades: {
    calidad: { id: string; nombre: string };
    stockOd: number;
    stockOi: number;
    enStock: boolean;
  }[];
};

export default async function Disponibilidad({
  searchParams,
}: PageProps<"/inventario/disponibilidad">) {
  const parametros = await searchParams;
  await exigirPermiso("inventario");
  const valores = Object.fromEntries(
    CAMPOS.flatMap((campo) => {
      const valor = parametros[campo];
      return typeof valor === "string" && valor ? [[campo, valor]] : [];
    }),
  ) as Partial<Record<(typeof CAMPOS)[number], string>>;

  let respuesta: Respuesta | undefined;
  let error: string | undefined;
  if (valores.odEsfera && valores.oiEsfera) {
    try {
      respuesta = await api<Respuesta>(
        `/inventario/disponibilidad?${new URLSearchParams(valores)}`,
      );
    } catch (causa) {
      if (!(causa instanceof ApiError && causa.status === 400)) throw causa;
      error = "Revisa las medidas: van en pasos de 0.25.";
    }
  }
  const misma =
    respuesta && textoMedida(respuesta.od) === textoMedida(respuesta.oi);

  return (
    <>
      <Titulo>¿Hay lunas para esta receta?</Titulo>
      <form className="mb-6 flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Ojo nombre="Ojo derecho (OD)" prefijo="od" valores={valores} />
          <Ojo nombre="Ojo izquierdo (OI)" prefijo="oi" valores={valores} />
        </div>
        <div className="grid items-end gap-4 sm:grid-cols-[1fr_auto]">
          <Seleccion
            etiqueta="Tipo"
            name="tipoVision"
            opciones={Object.entries(TIPOS_VISION)}
            defaultValue={valores.tipoVision ?? "MONOFOCAL"}
          />
          <Boton type="submit">Consultar</Boton>
        </div>
      </form>

      {error && <Aviso tipo="error">{error}</Aviso>}
      {respuesta && (
        <>
          <p className="mb-3 text-tenue">
            OD {textoMedida(respuesta.od)} · OI {textoMedida(respuesta.oi)}
            {misma && ". Es la misma medida en ambos ojos: hacen falta 2 unidades."}
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {respuesta.calidades.map(({ calidad, stockOd, stockOi, enStock }) => (
              <li key={calidad.id}>
                <Panel titulo={calidad.nombre}>
                  <Etiqueta tono={enStock ? "exito" : "alerta"}>
                    {enStock ? "Hay en stock" : "Pedir al laboratorio"}
                  </Etiqueta>
                  <p className="mt-3">
                    {misma ? (
                      <>Unidades: {stockOd}</>
                    ) : (
                      <>
                        OD: {stockOd} · OI: {stockOi}
                      </>
                    )}
                  </p>
                </Panel>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function Ojo({
  nombre,
  prefijo,
  valores,
}: {
  nombre: string;
  prefijo: "od" | "oi";
  valores: Partial<Record<(typeof CAMPOS)[number], string>>;
}) {
  return (
    <fieldset className="rounded-lg border border-linea bg-white p-4">
      <legend className="px-1 font-medium">{nombre}</legend>
      <div className="grid grid-cols-2 gap-4">
        <Campo
          etiqueta="Esfera"
          name={`${prefijo}Esfera`}
          type="number"
          step="0.25"
          min={-30}
          max={30}
          defaultValue={valores[`${prefijo}Esfera`]}
          required
        />
        <Campo
          etiqueta="Cilindro"
          name={`${prefijo}Cilindro`}
          type="number"
          step="0.25"
          min={-10}
          max={10}
          placeholder="0.00"
          defaultValue={valores[`${prefijo}Cilindro`]}
        />
      </div>
    </fieldset>
  );
}

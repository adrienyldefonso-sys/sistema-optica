import { notFound } from "next/navigation";
import { Formulario } from "@/componentes/formulario";
import { Paginacion } from "@/componentes/paginacion";
import { Campo, Etiqueta, Panel, Titulo } from "@/componentes/ui";
import { api, ApiError } from "@/lib/api";
import {
  nivel,
  soles,
  textoMedida,
  TIPOS_VISION,
  type LunaStock,
  type PaginaMovimientos,
  type TipoVision,
} from "@/lib/lunas";
import { exigirPermiso, puede } from "@/lib/usuario";
import { fijarMinimoDeLuna, registrarSalida } from "../../acciones";
import { TablaMovimientos } from "../../tabla-movimientos";
import { FormularioSalida } from "./formulario-salida";

type Luna = LunaStock & {
  calidadId: string;
  tipoVision: TipoVision;
  costoPromedio?: string;
  calidad: { nombre: string };
};

export default async function DetalleLuna({
  params,
  searchParams,
}: PageProps<"/inventario/lunas/[id]">) {
  const [{ id }, parametros] = await Promise.all([params, searchParams]);
  const usuario = await exigirPermiso("inventario");
  const pagina = Math.max(1, Math.trunc(Number(parametros.pagina)) || 1);
  const luna = await api<Luna>(`/inventario/lunas/${encodeURIComponent(id)}`).catch(
    (error: unknown): never => {
      if (error instanceof ApiError && [400, 404].includes(error.status)) notFound();
      throw error;
    },
  );
  const { registros, total, paginas } = await api<PaginaMovimientos>(
    `/inventario/movimientos?${new URLSearchParams({ lunaVarianteId: luna.id, pagina: String(pagina) })}`,
  );
  const gestiona = puede(usuario, "inventario", "gestionar");
  const estado = nivel(luna);

  return (
    <>
      <Titulo>{textoMedida(luna)}</Titulo>
      <p className="-mt-4 mb-6 text-tenue">
        {luna.calidad.nombre} · {TIPOS_VISION[luna.tipoVision]}
      </p>
      <dl className="mb-6 flex flex-wrap gap-x-10 gap-y-4">
        <Dato nombre="Stock">
          {luna.stockActual}{" "}
          {estado !== "bien" && (
            <Etiqueta tono={estado === "agotada" ? "error" : "alerta"}>
              {estado === "agotada" ? "Agotada" : "En el mínimo o menos"}
            </Etiqueta>
          )}
        </Dato>
        <Dato nombre="Stock mínimo">{luna.stockMinimo || "Sin definir"}</Dato>
        {luna.costoPromedio !== undefined && (
          <Dato nombre="Costo promedio">{soles(luna.costoPromedio)}</Dato>
        )}
      </dl>

      {puede(usuario, "lunas", "gestionar") && (
        <div className="mb-6 grid items-start gap-6 lg:grid-cols-2">
          {gestiona && (
            <Panel titulo="Registrar salida">
              <FormularioSalida
                accion={registrarSalida.bind(null, luna.id)}
                stock={luna.stockActual}
              />
            </Panel>
          )}
          <Panel titulo="Stock mínimo">
            <Formulario
              accion={fijarMinimoDeLuna.bind(null, {
                calidadId: luna.calidadId,
                tipoVision: luna.tipoVision,
                esfera: Number(luna.esfera),
                cilindro: Number(luna.cilindro),
              })}
              enviar="Guardar mínimo"
              variante="secundario"
            >
              <Campo
                etiqueta="Avisar cuando queden"
                ayuda="Con 0 no se avisa."
                name="stockMinimo"
                type="number"
                min={0}
                max={10000}
                defaultValue={luna.stockMinimo}
                required
              />
            </Formulario>
          </Panel>
        </div>
      )}

      <h2 className="mb-3 text-lg font-semibold">Kardex</h2>
      {registros.length === 0 ? (
        <p className="text-tenue">Esta luna todavía no tiene movimientos.</p>
      ) : (
        <TablaMovimientos movimientos={registros} conCosto={gestiona} />
      )}
      <Paginacion
        pagina={pagina}
        paginas={paginas}
        total={total}
        irA={(n) => `/inventario/lunas/${luna.id}?pagina=${n}`}
      />
    </>
  );
}

function Dato({ nombre, children }: { nombre: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-tenue">{nombre}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

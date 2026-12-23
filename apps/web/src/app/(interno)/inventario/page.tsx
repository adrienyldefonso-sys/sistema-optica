import Link from "next/link";
import { claseBoton, Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import {
  claveMedida,
  ejes,
  type LunaStock,
  nivel,
  type ResumenLunas,
  TIPOS_VISION,
} from "@/lib/lunas";
import { exigirPermiso, puede } from "@/lib/usuario";
import { Rejilla } from "./rejilla";
import { TarjetasLunas } from "./resumen-lunas";
import { leerSeleccion, SinCalidades } from "./seleccion";

const NIVELES = {
  bien: { clase: "bg-exito-suave text-exito", texto: "Suficiente" },
  baja: { clase: "bg-alerta-suave text-alerta", texto: "En el mínimo o menos" },
  agotada: { clase: "bg-error-suave text-error", texto: "Agotada" },
};

/** Partes de la grilla. Las dos primeras empiezan en la medida más baja, la que más se busca. */
const PARTES = {
  negativas: { nombre: "Negativas", incluye: (esfera: number) => esfera <= 0 },
  positivas: { nombre: "Positivas", incluye: (esfera: number) => esfera > 0 },
  todas: { nombre: "Todas", incluye: () => true },
};
type Parte = keyof typeof PARTES;

export default async function Stock({ searchParams }: PageProps<"/inventario">) {
  const parametros = await searchParams;
  const usuario = await exigirPermiso("inventario");
  const [{ calidades, calidad, tipoVision }, resumen] = await Promise.all([
    leerSeleccion(parametros),
    api<ResumenLunas[]>("/inventario/resumen"),
  ]);
  if (!calidad) return <SinCalidades />;
  const parte: Parte =
    typeof parametros.esferas === "string" && Object.hasOwn(PARTES, parametros.esferas)
      ? (parametros.esferas as Parte)
      : "negativas";

  const { lunas } = await api<{ lunas: LunaStock[] }>(
    `/inventario/matriz?${new URLSearchParams({ calidadId: calidad.id, tipoVision })}`,
  );
  const porMedida = new Map(lunas.map((luna) => [claveMedida(luna), luna]));
  const unidadesDe = (p: Parte) =>
    lunas
      .filter((luna) => PARTES[p].incluye(Number(luna.esfera)))
      .reduce((suma, luna) => suma + luna.stockActual, 0);
  const { esferas, cilindros } = ejes(calidad, lunas);
  const visibles = esferas.filter(PARTES[parte].incluye);
  if (parte === "positivas") visibles.reverse();
  const inactivas = calidades.filter((c) => !c.activa);
  const enlace = (cambios: Record<string, string>) =>
    `/inventario?${new URLSearchParams({ calidadId: calidad.id, tipoVision, esferas: parte, ...cambios })}`;
  return (
    <>
      <Titulo
        accion={
          puede(usuario, "lunas", "gestionar") && (
            <Link
              href={`/inventario/ingreso?${new URLSearchParams({ calidadId: calidad.id, tipoVision })}`}
              className={claseBoton()}
            >
              Ingresar lunas
            </Link>
          )
        }
      >
        Stock de lunas
      </Titulo>
      <TarjetasLunas resumen={resumen} elegida={{ calidadId: calidad.id, tipoVision }} />
      {inactivas.length > 0 && (
        <p className="mt-3 text-sm text-tenue">
          Calidades inactivas:{" "}
          {inactivas.map((c, i) => (
            <span key={c.id}>
              {i > 0 && ", "}
              <Link href={enlace({ calidadId: c.id })} className="underline underline-offset-4">
                {c.nombre}
              </Link>
            </span>
          ))}
        </p>
      )}

      <div className="mt-8 mb-3 flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-lg font-semibold">
          {calidad.nombre}, {TIPOS_VISION[tipoVision].toLowerCase()}
        </h2>
        <div className="flex flex-wrap gap-4">
          <Opciones
            nombre="Tipo"
            opciones={Object.entries(TIPOS_VISION).map(([valor, texto]) => ({
              texto,
              ruta: enlace({ tipoVision: valor }),
              activa: valor === tipoVision,
            }))}
          />
          <Opciones
            nombre="Esferas"
            opciones={(Object.keys(PARTES) as Parte[]).map((p) => ({
              texto: `${PARTES[p].nombre} (${unidadesDe(p)})`,
              ruta: enlace({ esferas: p }),
              activa: p === parte,
            }))}
          />
        </div>
      </div>
      <Rejilla
        esferas={visibles}
        cilindros={cilindros}
        celda={(clave, medida) => {
          const luna = porMedida.get(clave);
          if (!luna) return <span className="text-tenue">·</span>;
          const { clase, texto } = NIVELES[nivel(luna)];
          return (
            <Link
              href={`/inventario/lunas/${luna.id}`}
              prefetch={false}
              aria-label={`${medida}: ${luna.stockActual} unidades, ${texto.toLowerCase()}`}
              className={`flex h-11 min-w-16 items-center justify-center rounded font-medium hover:ring-2 hover:ring-marca ${clase}`}
            >
              {luna.stockActual}
            </Link>
          );
        }}
      />
      <ul className="mt-3 flex flex-wrap gap-2 text-sm">
        {Object.values(NIVELES).map(({ clase, texto }) => (
          <li key={texto} className={`rounded px-2 py-0.5 ${clase}`}>
            {texto}
          </li>
        ))}
        <li className="px-2 py-0.5 text-tenue">· Nunca ingresó</li>
      </ul>
      <p className="mt-2 text-sm text-tenue">
        Unidades por medida, no pares. Toca una medida para ver su kardex.
      </p>
    </>
  );
}

function Opciones({
  nombre,
  opciones,
}: {
  nombre: string;
  opciones: { texto: string; ruta: string; activa: boolean }[];
}) {
  return (
    <nav aria-label={nombre} className="flex flex-wrap rounded-md border border-linea bg-white p-0.5">
      {opciones.map(({ texto, ruta, activa }) => (
        <Link
          key={texto}
          href={ruta}
          scroll={false}
          aria-current={activa ? "true" : undefined}
          className={`flex min-h-10 items-center rounded px-3 text-sm whitespace-nowrap tabular-nums ${
            activa ? "bg-marca font-medium text-white" : "hover:bg-marca-suave"
          }`}
        >
          {texto}
        </Link>
      ))}
    </nav>
  );
}

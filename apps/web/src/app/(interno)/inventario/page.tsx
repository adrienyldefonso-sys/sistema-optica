import Link from "next/link";
import { Titulo } from "@/componentes/ui";
import { api } from "@/lib/api";
import { claveMedida, ejes, nivel, type LunaStock } from "@/lib/lunas";
import { exigirPermiso } from "@/lib/usuario";
import { Rejilla } from "./rejilla";
import { leerSeleccion, SelectorLuna, SinCalidades } from "./seleccion";

const NIVELES = {
  bien: { clase: "bg-exito-suave text-exito", texto: "Suficiente" },
  baja: { clase: "bg-alerta-suave text-alerta", texto: "En el mínimo o menos" },
  agotada: { clase: "bg-error-suave text-error", texto: "Agotada" },
};

export default async function Stock({ searchParams }: PageProps<"/inventario">) {
  const parametros = await searchParams;
  await exigirPermiso("inventario");
  const { calidades, calidad, tipoVision } = await leerSeleccion(parametros);
  if (!calidad) return <SinCalidades />;

  const { lunas } = await api<{ lunas: LunaStock[] }>(
    `/inventario/matriz?${new URLSearchParams({ calidadId: calidad.id, tipoVision })}`,
  );
  const porMedida = new Map(lunas.map((luna) => [claveMedida(luna), luna]));
  const unidades = lunas.reduce((suma, luna) => suma + luna.stockActual, 0);
  return (
    <>
      <Titulo>Stock de lunas</Titulo>
      <SelectorLuna calidades={calidades} calidadId={calidad.id} tipoVision={tipoVision} />
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p>
          <strong className="text-base">{unidades}</strong> unidades en stock
        </p>
        <ul className="flex flex-wrap gap-2">
          {Object.values(NIVELES).map(({ clase, texto }) => (
            <li key={texto} className={`rounded px-2 py-0.5 ${clase}`}>
              {texto}
            </li>
          ))}
          <li className="px-2 py-0.5 text-tenue">· Nunca ingresó</li>
        </ul>
      </div>
      <Rejilla
        {...ejes(calidad, lunas)}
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
      <p className="mt-3 text-sm text-tenue">
        Unidades por medida, no pares. Toca una medida para ver su kardex.
      </p>
    </>
  );
}

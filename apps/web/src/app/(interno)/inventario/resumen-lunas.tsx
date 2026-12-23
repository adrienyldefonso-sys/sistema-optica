import Link from "next/link";
import { Etiqueta } from "@/componentes/ui";
import { TIPOS_VISION, type ResumenLunas } from "@/lib/lunas";

const formato = new Intl.NumberFormat("es-PE");

/** Una tarjeta por calidad y tipo, con lo que hay; lleva a su grilla. */
export function TarjetasLunas({
  resumen,
  elegida,
}: {
  resumen: ResumenLunas[];
  elegida?: { calidadId: string; tipoVision: string };
}) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {resumen.map((r) => {
        const { calidadId, tipoVision } = r;
        const activa = elegida?.calidadId === calidadId && elegida.tipoVision === tipoVision;
        return (
          <li key={`${calidadId}/${tipoVision}`}>
            <Link
              href={`/inventario?${new URLSearchParams({ calidadId, tipoVision })}`}
              aria-current={activa ? "true" : undefined}
              className={`flex h-full flex-col gap-1 rounded-lg border p-4 transition-colors ${
                activa
                  ? "border-marca bg-marca-suave ring-1 ring-marca"
                  : "border-linea bg-white hover:border-marca"
              }`}
            >
              <span className="font-medium">
                {r.calidad}
                {tipoVision !== "MONOFOCAL" && `, ${TIPOS_VISION[tipoVision].toLowerCase()}`}
              </span>
              <span>
                <span className="text-3xl font-semibold tracking-tight tabular-nums">
                  {formato.format(r.unidades)}
                </span>
                <span className="ml-2 text-tenue">{r.unidades === 1 ? "luna" : "lunas"}</span>
              </span>
              <span className="mt-1 flex flex-wrap gap-2">
                {r.agotadas > 0 && (
                  <Etiqueta tono="error">
                    {r.agotadas} {r.agotadas === 1 ? "medida agotada" : "medidas agotadas"}
                  </Etiqueta>
                )}
                {r.porReponer > 0 && (
                  <Etiqueta tono="alerta">{r.porReponer} por reponer</Etiqueta>
                )}
                {r.unidades > 0 && r.agotadas + r.porReponer === 0 && (
                  <Etiqueta tono="exito">Nada por reponer</Etiqueta>
                )}
                {r.unidades + r.agotadas === 0 && <Etiqueta>Sin ingresos aún</Etiqueta>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

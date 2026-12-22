import Link from "next/link";
import type { ReactNode } from "react";
import { claseEnlace } from "@/componentes/ui";
import {
  ESTADOS_ORDEN,
  ESTADOS_VENTA,
  type Historial,
  resumenOjo,
  TIPOS_VISION,
} from "@/lib/clinica";
import { diaDe, fechaDia } from "@/lib/fechas";

type Evento = { clave: string; dia: string; tipo: string; contenido: ReactNode };

/** Consultas, recetas, compras y trabajos juntos, de lo más nuevo a lo más antiguo (RF-05). */
export function LineaDeTiempo({
  pacienteId,
  historial: { consultas, recetas, compras, trabajos },
}: {
  pacienteId: string;
  historial: Historial;
}) {
  const eventos: Evento[] = [
    ...trabajos.map((t) => ({
      clave: t.id,
      dia: diaDe(t.fecha),
      tipo: "Trabajo",
      contenido: (
        <p>
          <Link href={`/ordenes/${t.id}`} className={claseEnlace}>
            Orden {t.codigo}
          </Link>
          : {ESTADOS_ORDEN[t.estado].toLowerCase()}.{" "}
          {t.fechaEntrega
            ? `Entregada el ${fechaDia(diaDe(t.fechaEntrega))}.`
            : t.estado !== "ANULADA" && `Prometida para el ${fechaDia(t.fechaPrometida)}.`}
        </p>
      ),
    })),
    ...compras.map((c) => ({
      clave: c.id,
      dia: diaDe(c.fecha),
      tipo: "Compra",
      contenido: (
        <p>
          <Link href={`/ventas/${c.id}`} className={claseEnlace}>
            S/ {Number(c.total).toFixed(2)}
          </Link>
          , {ESTADOS_VENTA[c.estado].toLowerCase()}
          {Number(c.saldo) > 0 && `. Saldo: S/ ${Number(c.saldo).toFixed(2)}`}
        </p>
      ),
    })),
    ...recetas.map((r) => ({
      clave: r.id,
      dia: r.fecha.slice(0, 10),
      tipo: r.externa ? "Receta externa" : "Receta",
      contenido: (
        <>
          <Link href={`/recetas/${r.id}`} className={claseEnlace}>
            {TIPOS_VISION[r.tipoVision]}
          </Link>
          <p className="tabular-nums">OD {resumenOjo(r, "od")}</p>
          <p className="tabular-nums">OI {resumenOjo(r, "oi")}</p>
          <p className="text-sm text-tenue">{r.especialistaExterno ?? r.optometrista.nombre}</p>
        </>
      ),
    })),
    ...consultas.map((c) => ({
      clave: c.id,
      dia: diaDe(c.fecha),
      tipo: "Consulta",
      contenido: (
        <>
          <Link href={`/pacientes/${pacienteId}/consultas/${c.id}`} className={claseEnlace}>
            {c.motivo}
          </Link>
          {c.diagnostico && <p>{c.diagnostico}</p>}
          <p className="text-sm text-tenue">{c.optometrista.nombre}</p>
        </>
      ),
    })),
  ].sort((a, b) => b.dia.localeCompare(a.dia));

  if (eventos.length === 0) {
    return <p className="text-tenue">Todavía no tiene consultas ni recetas.</p>;
  }
  return (
    <ol className="flex flex-col divide-y divide-linea">
      {eventos.map(({ clave, dia, tipo, contenido }) => (
        <li key={clave} className="grid gap-1 py-4 first:pt-0 last:pb-0 sm:grid-cols-[9rem_1fr]">
          <div>
            <p className="font-medium">{tipo}</p>
            <time dateTime={dia} className="text-sm text-tenue">
              {fechaDia(dia)}
            </time>
          </div>
          <div className="min-w-0 break-words">{contenido}</div>
        </li>
      ))}
    </ol>
  );
}

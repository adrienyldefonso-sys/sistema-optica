import Link from "next/link";
import type { ReactNode } from "react";
import type { NombreIcono } from "@/lib/modulos";
import { Icono } from "./iconos";

/** Una cifra con su nombre; con `ruta`, lleva al detalle. */
export function Dato({
  nombre,
  valor,
  detalle,
  ruta,
  icono,
}: {
  nombre: string;
  valor: ReactNode;
  detalle?: ReactNode;
  ruta?: string;
  icono?: NombreIcono;
}) {
  const contenido = (
    <>
      <span className="flex items-start justify-between gap-2">
        <span className="text-sm text-tenue">{nombre}</span>
        {icono && <Icono nombre={icono} className="size-5 shrink-0 text-verde" />}
      </span>
      <span className="mt-1 block text-2xl font-semibold tracking-tight">{valor}</span>
      {detalle && <span className="mt-1 block text-sm text-tenue">{detalle}</span>}
    </>
  );
  const clase = "block h-full rounded-lg border border-linea bg-white p-4";
  return ruta ? (
    <Link href={ruta} className={`${clase} transition-colors hover:border-marca`}>
      {contenido}
    </Link>
  ) : (
    <div className={clase}>{contenido}</div>
  );
}

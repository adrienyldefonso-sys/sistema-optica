import Link from "next/link";
import type { ReactNode } from "react";

/** Una cifra con su nombre; con `ruta`, lleva al detalle. */
export function Dato({
  nombre,
  valor,
  detalle,
  ruta,
}: {
  nombre: string;
  valor: ReactNode;
  detalle?: ReactNode;
  ruta?: string;
}) {
  const contenido = (
    <>
      <span className="block text-sm text-tenue">{nombre}</span>
      <span className="block text-2xl font-semibold tracking-tight">{valor}</span>
      {detalle && <span className="mt-1 block text-sm text-tenue">{detalle}</span>}
    </>
  );
  const clase = "block h-full rounded-lg border border-linea bg-white p-4";
  return ruta ? (
    <Link href={ruta} className={`${clase} hover:border-marca`}>
      {contenido}
    </Link>
  ) : (
    <div className={clase}>{contenido}</div>
  );
}

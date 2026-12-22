"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Pestanas({
  nombre,
  enlaces,
}: {
  nombre: string;
  enlaces: { nombre: string; ruta: string }[];
}) {
  const actual = usePathname();
  // Los detalles (/inventario/lunas/…, /ventas/…) pertenecen a la primera pestaña.
  const activa =
    enlaces.slice(1).find(({ ruta }) => actual === ruta || actual.startsWith(`${ruta}/`)) ??
    enlaces[0];
  return (
    <nav
      aria-label={nombre}
      className="mb-6 flex flex-wrap gap-x-1 border-b border-linea print:hidden"
    >
      {enlaces.map((enlace) => (
        <Link
          key={enlace.ruta}
          href={enlace.ruta}
          aria-current={enlace === activa ? "page" : undefined}
          className={`-mb-px flex min-h-11 items-center border-b-2 px-3 whitespace-nowrap ${
            enlace === activa
              ? "border-marca font-medium text-marca"
              : "border-transparent text-tenue hover:text-tinta"
          }`}
        >
          {enlace.nombre}
        </Link>
      ))}
    </nav>
  );
}

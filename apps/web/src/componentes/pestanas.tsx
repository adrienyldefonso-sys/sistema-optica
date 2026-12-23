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
      className="mb-6 flex gap-x-1 overflow-x-auto overflow-y-hidden border-b border-linea md:flex-wrap print:hidden"
    >
      {enlaces.map((enlace) => (
        <Link
          key={enlace.ruta}
          href={enlace.ruta}
          aria-current={enlace === activa ? "page" : undefined}
          className={`flex md:-mb-px min-h-11 items-center border-b-2 px-3 whitespace-nowrap ${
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

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Tiene su propio enlace en el menú. */
const AVISOS = "/inventario/avisos";

export function Menu({ enlaces }: { enlaces: { nombre: string; ruta: string }[] }) {
  const actual = usePathname();
  return (
    <nav aria-label="Módulos" className="flex gap-1 overflow-x-auto md:flex-col">
      {enlaces.map(({ nombre, ruta }) => {
        const activo =
          actual === ruta || (actual.startsWith(`${ruta}/`) && !actual.startsWith(AVISOS));
        return (
          <Link
            key={ruta}
            href={ruta}
            aria-current={activo ? "page" : undefined}
            className={`flex min-h-11 items-center rounded-md px-3 whitespace-nowrap transition-colors ${
              activo ? "bg-white font-medium text-marca" : "text-white hover:bg-marca-fuerte"
            }`}
          >
            {nombre}
          </Link>
        );
      })}
    </nav>
  );
}

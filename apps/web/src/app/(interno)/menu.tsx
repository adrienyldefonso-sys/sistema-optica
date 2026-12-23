"use client";

import { Keyboard, Menu as IconoMenu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { Icono } from "@/componentes/iconos";
import { Tecla } from "@/componentes/tecla";
import type { NombreIcono } from "@/lib/modulos";

/** Tiene su propio enlace en el menú. */
const AVISOS = "/inventario/avisos";

export type AreaMenu = {
  nombre?: string;
  enlaces: { nombre: string; ruta: string; icono: NombreIcono }[];
};

export function Menu({ areas }: { areas: AreaMenu[] }) {
  const actual = usePathname();
  return (
    <nav aria-label="Módulos" className="flex flex-col gap-4">
      {areas.map(({ nombre, enlaces }) => (
        <div key={nombre ?? ""}>
          {nombre && (
            <p className="mb-1 px-3 text-xs font-semibold tracking-wide text-white/70">{nombre}</p>
          )}
          <ul className="flex flex-col gap-0.5">
            {enlaces.map((enlace) => {
              const { ruta } = enlace;
              const activo =
                actual === ruta || (actual.startsWith(`${ruta}/`) && !actual.startsWith(AVISOS));
              return (
                <li key={ruta}>
                  <Link
                    href={ruta}
                    aria-current={activo ? "page" : undefined}
                    className={`flex min-h-11 items-center gap-3 rounded-md px-3 transition-colors md:min-h-10 ${
                      activo ? "bg-white font-medium text-marca" : "text-white hover:bg-white/10"
                    }`}
                  >
                    <Icono nombre={enlace.icono} />
                    {enlace.nombre}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** En el celular el menú se abre con un botón; en la PC está siempre a la vista. */
export function Desplegable({ children }: { children: ReactNode }) {
  const actual = usePathname();
  const [abiertoEn, setAbiertoEn] = useState<string>();
  // Al cambiar de página se cierra solo.
  const abierto = abiertoEn === actual;
  return (
    <>
      <button
        type="button"
        aria-expanded={abierto}
        aria-controls="menu"
        onClick={() => setAbiertoEn(abierto ? undefined : actual)}
        className="absolute top-3 right-3 flex min-h-11 items-center gap-2 rounded-md px-3 hover:bg-white/10 md:hidden"
      >
        {abierto ? <X aria-hidden className="size-5" /> : <IconoMenu aria-hidden className="size-5" />}
        {abierto ? "Cerrar" : "Menú"}
      </button>
      <div
        id="menu"
        className={`${abierto ? "flex" : "hidden"} flex-1 flex-col gap-4 md:flex`}
      >
        {children}
      </div>
    </>
  );
}

/** Abre la lista de atajos, igual que F1. En el celular no hace falta. */
export function BotonAtajos() {
  return (
    <button
      type="button"
      onClick={() => dispatchEvent(new KeyboardEvent("keydown", { key: "F1" }))}
      className="hidden min-h-10 w-full items-center gap-3 rounded-md px-3 text-left hover:bg-white/10 md:flex"
    >
      <Keyboard aria-hidden className="size-5 shrink-0" />
      <span className="flex-1">Atajos de teclado</span>
      <Tecla enOscuro>F1</Tecla>
    </button>
  );
}

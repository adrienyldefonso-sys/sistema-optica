import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/componentes/logo";
import { api, ApiError } from "@/lib/api";
import type { Pendientes } from "@/lib/avisos";
import { MODULOS } from "@/lib/modulos";
import { ROLES } from "@/lib/tipos";
import { puede, usuarioActual } from "@/lib/usuario";
import { cerrarSesion } from "./acciones";
import { AvisosVenta } from "./avisos-venta";
import { Menu } from "./menu";

export const metadata: Metadata = { robots: { index: false } };

export default function LayoutInterno({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="flex flex-col gap-3 bg-marca p-3 text-white md:min-h-screen md:w-60 md:shrink-0 md:gap-6 md:p-4">
        <Link href="/inicio" className="self-start px-3 pt-1 md:pt-3">
          <Logo className="h-9 md:h-11" />
        </Link>
        <Suspense>
          <Lateral />
        </Suspense>
      </aside>
      <main className="w-full max-w-6xl min-w-0 flex-1 p-4 md:p-8">
        <Suspense fallback={<p className="text-tenue">Cargando…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}

async function Lateral() {
  const usuario = await usuarioActual();
  const enlaces = MODULOS.flatMap(({ modulo, nombre, ruta }) =>
    ruta && puede(usuario, modulo) ? [{ nombre, ruta }] : [],
  );
  return (
    <>
      {!usuario.debeCambiarPassword && (
        <Menu enlaces={[{ nombre: "Inicio", ruta: "/inicio" }, ...enlaces]} />
      )}
      {!usuario.debeCambiarPassword && puede(usuario, "lunas", "gestionar") && (
        <Suspense>
          <Avisos />
        </Suspense>
      )}
      <div className="flex items-center justify-between gap-2 border-t border-white/20 pt-3 md:mt-auto md:flex-col md:items-stretch">
        <Link href="/cuenta" className="rounded-md px-3 py-1.5 hover:bg-marca-fuerte">
          <span className="block font-medium">{usuario.nombre}</span>
          <span className="block text-sm text-white/80">
            {ROLES[usuario.rol]} · {usuario.sede.nombre}
          </span>
        </Link>
        <form action={cerrarSesion}>
          <button className="min-h-11 w-full rounded-md px-3 text-left whitespace-nowrap hover:bg-marca-fuerte">
            Cerrar sesión
          </button>
        </form>
      </div>
    </>
  );
}

async function Avisos() {
  const pendientes = await api<Pendientes>("/inventario/avisos/pendientes").catch(
    (error: unknown) => {
      // Un aviso que no carga no debe tumbar el menú.
      if (error instanceof ApiError) return null;
      throw error;
    },
  );
  return pendientes && <AvisosVenta inicial={pendientes} />;
}

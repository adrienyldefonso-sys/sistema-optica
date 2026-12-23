import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/componentes/logo";
import { api, ApiError } from "@/lib/api";
import type { Pendientes } from "@/lib/avisos";
import { atajosDe } from "@/lib/atajos";
import { AREAS } from "@/lib/modulos";
import { ROLES } from "@/lib/tipos";
import { puede, usuarioActual } from "@/lib/usuario";
import { cerrarSesion } from "./acciones";
import { AvisosVenta } from "./avisos-venta";
import { Atajos } from "./atajos";
import { BotonAtajos, Desplegable, Menu } from "./menu";

export const metadata: Metadata = {
  title: "Ares Vision",
  robots: { index: false },
  manifest: "/sistema.webmanifest",
};

export default function LayoutInterno({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="relative flex flex-col gap-3 bg-linear-to-b from-noche to-marca p-3 text-white md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:gap-5 md:overflow-y-auto md:p-4 print:hidden">
        <Link href="/inicio" className="self-start px-3 pt-1 md:pt-3">
          <Logo className="h-9 md:h-11" />
        </Link>
        <Suspense>
          <Lateral />
        </Suspense>
      </aside>
      <main className="w-full max-w-7xl min-w-0 flex-1 p-4 md:p-8">
        <Suspense fallback={<p className="text-tenue">Cargando…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}

async function Lateral() {
  const usuario = await usuarioActual();
  const areas = AREAS.map(({ nombre, modulos }) => ({
    nombre,
    enlaces: modulos
      .filter(({ modulo }) => puede(usuario, modulo))
      .map(({ nombre, ruta, icono }) => ({ nombre, ruta, icono })),
  })).filter(({ enlaces }) => enlaces.length > 0);
  const inicio = { enlaces: [{ nombre: "Inicio", ruta: "/inicio", icono: "inicio" as const }] };
  return (
    <>
      {!usuario.debeCambiarPassword && (
        <Atajos atajos={atajosDe((modulo, accion) => puede(usuario, modulo, accion))} />
      )}
      <Desplegable>
      {!usuario.debeCambiarPassword && (
        <Menu areas={[inicio, ...areas]} />
      )}
      {!usuario.debeCambiarPassword && puede(usuario, "lunas", "gestionar") && (
        <Suspense>
          <Avisos />
        </Suspense>
      )}
      <div className="flex flex-col gap-0.5 border-t border-white/20 pt-3 md:mt-auto">
        {!usuario.debeCambiarPassword && <BotonAtajos />}
        <Link href="/cuenta" className="rounded-md px-3 py-1.5 hover:bg-white/10">
          <span className="block font-medium">{usuario.nombre}</span>
          <span className="block text-sm text-white/80">
            {ROLES[usuario.rol]} · {usuario.sede.nombre}
          </span>
        </Link>
        <form action={cerrarSesion}>
          <button className="min-h-11 w-full rounded-md px-3 text-left whitespace-nowrap hover:bg-white/10">
            Cerrar sesión
          </button>
        </form>
      </div>
      </Desplegable>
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

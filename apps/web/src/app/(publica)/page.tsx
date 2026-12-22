import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { claseBoton, claseEnlace } from "@/componentes/ui";
import { obtenerCatalogo } from "@/lib/optica";
import { TarjetaLuna } from "./lunas";
import { Optotipo } from "./optotipo";
import { Ubicacion } from "./ubicacion";

export const metadata: Metadata = {
  title: { absolute: "Óptica Ares Vision en Canto Grande | Medida de la vista y lentes" },
  alternates: { canonical: "/" },
};

const PASOS = [
  ["Medimos tu vista", "El optometrista te examina y registra tu receta."],
  ["Eliges luna y montura", "Comparas calidades y te probamos las monturas."],
  ["Armamos tus lentes", "Se montan y se revisan antes de avisarte."],
  ["Los recoges", "Con tu código ves en esta web en qué va tu pedido."],
];

export default function Portada() {
  return (
    <>
      <section className="grid bg-marca text-white lg:grid-cols-2">
        <div className="flex flex-col justify-center gap-6 px-4 py-14 sm:px-6 lg:py-20 lg:pr-12 lg:pl-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))]">
          <h1 className="text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl">
            Tu vista, bien medida. Tus lentes, a tu medida.
          </h1>
          <p className="max-w-md text-lg text-white/90">
            Óptica Ares Vision, en Av. San Martín, cerca del Mercado 10 de Canto Grande.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/reservar"
              className="inline-flex min-h-12 items-center rounded-md bg-white px-5 font-semibold text-marca-fuerte hover:bg-marca-suave"
            >
              Reservar una cita
            </Link>
            <Link
              href="/pedido"
              className="inline-flex min-h-12 items-center rounded-md border border-white/50 px-5 font-medium hover:bg-marca-fuerte"
            >
              Consultar mi pedido
            </Link>
          </div>
        </div>
        <Optotipo />
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mb-10 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-3xl font-semibold tracking-tight">Nuestras lunas</h2>
          <Link href="/catalogo" className={claseEnlace}>
            Ver también las monturas
          </Link>
        </div>
        <Suspense>
          <Lunas />
        </Suspense>
      </section>

      <section className="bg-marca-suave">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="mb-10 text-3xl font-semibold tracking-tight">De la medida a tus lentes</h2>
          <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {PASOS.map(([titulo, texto]) => (
              <li key={titulo} className="border-t-2 border-marca pt-4">
                <h3 className="mb-1 text-lg font-semibold">{titulo}</h3>
                <p>{texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-marca text-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 sm:py-20 md:grid-cols-[1fr_1.4fr]">
          <h2 className="text-3xl font-semibold tracking-tight">Dónde estamos</h2>
          <Suspense>
            <Ubicacion />
          </Suspense>
        </div>
      </section>
    </>
  );
}

async function Lunas() {
  const catalogo = await obtenerCatalogo();
  if (!catalogo?.lunas.length) {
    return (
      <p>
        Trabajamos con varias calidades de luna.{" "}
        <Link href="/reservar" className={claseBoton()}>
          Reserva una cita
        </Link>
      </p>
    );
  }
  return (
    <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {catalogo.lunas.map((luna) => (
        <TarjetaLuna key={luna.id} luna={luna} />
      ))}
    </div>
  );
}

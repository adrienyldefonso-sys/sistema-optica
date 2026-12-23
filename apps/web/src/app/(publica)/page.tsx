import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { claseEnlace } from "@/componentes/ui";
import { obtenerCatalogo } from "@/lib/optica";
import { Conversacion } from "./conversacion";
import { ListaGuias } from "./guias/lista";
import mesa from "./imagenes/mesa.webp";
import { TarjetaLuna } from "./lunas";
import { Sala } from "./sala";
import { Ubicacion } from "./ubicacion";
import { BotonWhatsapp } from "./whatsapp";

export const metadata: Metadata = {
  title: { absolute: "Óptica Ares Vision en Canto Grande | Medida de la vista y lentes" },
  alternates: { canonical: "/" },
};

const PASOS = [
  ["Medimos tu vista", "El optometrista te examina y registra tu receta."],
  ["Eliges luna y montura", "Comparas calidades y te pruebas las monturas."],
  ["Armamos tus lentes", "Se montan y se revisan antes de avisarte."],
  ["Los recoges", "Con tu código ves en esta web en qué va tu pedido."],
];

const claseTitulo = "text-4xl leading-[1.02] font-bold tracking-tight text-balance sm:text-5xl";
const claseSeccion = "mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28";

export default function Portada() {
  return (
    <>
      <Sala />
      <section className="flex flex-col items-center justify-center gap-5 px-4 py-10 text-center sm:px-6 lg:min-h-68 lg:py-6">
        <h1 className="text-[2.6rem] leading-[0.98] font-bold tracking-tight text-balance text-noche sm:text-6xl">
          Mira bien, de cerca y de lejos.
        </h1>
        <p className="max-w-2xl text-lg text-balance text-tenue">
          Medimos tu vista y hacemos tus lentes en Av. San Martín, cerca del Mercado 10 de Canto
          Grande.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          <BotonWhatsapp>Reservar por WhatsApp</BotonWhatsapp>
          <Link href="/catalogo" className={`${claseEnlace} flex min-h-11 items-center`}>
            Ver lunas y monturas
          </Link>
        </div>
      </section>

      <section className="bg-bruma">
        <div className={claseSeccion}>
          <h2 className={`${claseTitulo} mb-12 max-w-2xl text-noche`}>
            Elige la luna según cómo vives
          </h2>
          <Suspense>
            <Lunas />
          </Suspense>
        </div>
      </section>

      <section className={`${claseSeccion} grid items-center gap-12 lg:grid-cols-2 lg:gap-20`}>
        <div className="flex flex-col items-start gap-6">
          <h2 className={`${claseTitulo} text-noche`}>Tu cita, por WhatsApp</h2>
          <p className="max-w-md text-lg">
            Escríbenos qué día te queda bien. Te respondemos con las horas libres y coordinamos ahí
            mismo.
          </p>
          <BotonWhatsapp>Escribir ahora</BotonWhatsapp>
          <Link href="/citas" className={claseEnlace}>
            Qué llevar a tu cita
          </Link>
        </div>
        <Conversacion />
      </section>

      <section className="bg-noche text-white">
        <div className="grid lg:grid-cols-2">
          <div className="relative min-h-72 overflow-hidden lg:min-h-0">
            <Image
              src={mesa}
              alt="Lentes de marco verde sobre una mesa clara, junto a un florero y dos libros."
              fill
              sizes="(max-width: 1023px) 100vw, 50vw"
              className="asentar object-cover"
            />
          </div>
          <div className="px-4 py-20 sm:px-6 lg:px-16 lg:py-28">
            <h2 className={`${claseTitulo} mb-10`}>De la medida a tus lentes</h2>
            <ol className="flex max-w-md flex-col gap-7">
              {PASOS.map(([titulo, texto], i) => (
                <li key={titulo} className="grid grid-cols-[2.5rem_1fr]">
                  <span aria-hidden className="font-titulo text-2xl font-bold text-[#7fd1bd]">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-2xl font-semibold">{titulo}</h3>
                    <p className="text-white/85">{texto}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className={claseSeccion}>
        <h2 className={`${claseTitulo} mb-10 text-noche`}>Guías para ver mejor</h2>
        <ListaGuias />
      </section>

      <section className="bg-bruma">
        <div className={`${claseSeccion} grid gap-8 md:grid-cols-2`}>
          <h2 className={`${claseTitulo} text-noche`}>Dónde estamos</h2>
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
    return <p className="text-lg">Trabajamos con varias calidades de luna. Pregúntanos por la tuya.</p>;
  }
  return (
    <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {catalogo.lunas.map((luna) => (
        <TarjetaLuna key={luna.id} luna={luna} />
      ))}
    </div>
  );
}

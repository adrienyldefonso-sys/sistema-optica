import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { claseEnlace } from "@/componentes/ui";
import { obtenerOptica } from "@/lib/optica";
import { Conversacion } from "../conversacion";
import { Encabezado } from "../encabezado";
import sala from "../imagenes/sala.webp";
import { BotonWhatsapp } from "../whatsapp";

export const metadata: Metadata = {
  title: "Citas por WhatsApp",
  description:
    "Reserva por WhatsApp tu medida de la vista en Óptica Ares Vision, Canto Grande. Qué escribir y qué llevar.",
  alternates: { canonical: "/citas" },
};

const LLEVAR = [
  ["Tus lentes actuales", "Aunque ya no los uses: sirven para comparar."],
  ["Tu última receta", "Si la tienes, en papel o en una foto."],
  ["Tu DNI", "Para abrir tu ficha con los datos correctos."],
  [
    "La lista de tus medicinas",
    "Cuéntanos también si tienes diabetes, presión alta o alguna enfermedad de los ojos.",
  ],
];

export default function Citas() {
  return (
    <>
      <Encabezado imagen={sala} posicion="50% 0%" titulo="Tu cita, por WhatsApp">
        <Suspense>
          <ComoPedirla />
        </Suspense>
      </Encabezado>
      <div className="mx-auto grid max-w-6xl gap-14 px-4 pb-20 sm:px-6 lg:grid-cols-2 lg:items-start lg:gap-20">
        <Conversacion />
        <section>
          <h2 className="mb-6 text-3xl font-bold tracking-tight text-noche">Qué llevar</h2>
          <ul className="flex flex-col gap-5">
            {LLEVAR.map(([titulo, texto]) => (
              <li key={titulo}>
                <h3 className="text-xl font-semibold">{titulo}</h3>
                <p className="text-tenue">{texto}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6">
            Si usas lentes de contacto, pregúntanos al reservar cuánto tiempo antes debes quitártelos.
            Los menores vienen con un adulto.
          </p>
        </section>
        <section className="rounded-3xl bg-bruma p-6 sm:p-8 lg:col-span-2">
          <h2 className="mb-2 text-2xl font-bold text-noche">Si es una urgencia, no esperes una cita</h2>
          <p className="max-w-3xl">
            Si pierdes la visión de golpe, ves destellos, muchas manchas nuevas o una sombra, o tienes
            dolor fuerte en el ojo, ve de inmediato a un servicio de emergencia.{" "}
            <Link href="/guias/cuando-medirte-la-vista" className={claseEnlace}>
              Cuándo medirte la vista
            </Link>
          </p>
        </section>
      </div>
    </>
  );
}

async function ComoPedirla() {
  const optica = await obtenerOptica();
  if (optica?.whatsapp) {
    return (
      <div className="flex flex-col items-center gap-6">
        <p>Toca el botón y el mensaje sale escrito. Solo dinos qué día te queda bien.</p>
        <BotonWhatsapp>Reservar por WhatsApp</BotonWhatsapp>
      </div>
    );
  }
  if (optica?.telefono) {
    return (
      <p>
        Por ahora, llámanos al{" "}
        <a href={`tel:${optica.telefono}`} className={claseEnlace}>
          {optica.telefono}
        </a>{" "}
        y coordinamos tu cita.
      </p>
    );
  }
  return <p>Por ahora, acércate a la tienda y te damos una cita.</p>;
}

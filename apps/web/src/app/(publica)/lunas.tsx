import Image from "next/image";
import type { Catalogo } from "@/lib/optica";
import antirreflejo from "./imagenes/luna-antirreflejo.webp";
import azul from "./imagenes/luna-azul.webp";
import fotocromatica from "./imagenes/luna-fotocromatica.webp";
import { ConsultarPorWhatsapp } from "./whatsapp";

/** Qué hace cada tratamiento, en palabras de quien usa los lentes. */
const TRATAMIENTOS: Record<string, string> = {
  Antirreflejo:
    "Reduce los reflejos sobre la luna: molestan menos los faros y las pantallas, y tus ojos se ven mejor.",
  "Filtro de luz azul": "Filtra parte de la luz azul que emiten el sol y las pantallas.",
  Fotocromático: "Se oscurece al sol y vuelve a aclararse en interiores.",
};

type Luna = Catalogo["lunas"][number];

/** La foto muestra el tratamiento que más se nota. */
function fotoDe(tratamientos: string[]) {
  if (tratamientos.includes("Fotocromático")) return fotocromatica;
  return tratamientos.includes("Filtro de luz azul") ? azul : antirreflejo;
}

export function TarjetaLuna({ luna }: { luna: Luna }) {
  return (
    <article className="flex flex-col">
      <div className="overflow-hidden rounded-2xl">
        <Image
          src={fotoDe(luna.tratamientos)}
          alt=""
          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 24rem"
          className="asentar"
        />
      </div>
      <h3 className="mt-5 text-2xl font-semibold text-noche">{luna.nombre}</h3>
      {luna.material && <p className="text-tenue">{luna.material}</p>}
      <ul className="mt-3 mb-2 flex flex-col gap-2">
        {luna.tratamientos.map((t) => (
          <li key={t}>
            <strong className="font-medium">{t}.</strong> {TRATAMIENTOS[t]}
          </li>
        ))}
      </ul>
      <div className="mt-auto">
        <ConsultarPorWhatsapp mensaje={`Hola, quisiera saber más sobre la luna ${luna.nombre}.`}>
          Consultar por esta luna
        </ConsultarPorWhatsapp>
      </div>
    </article>
  );
}

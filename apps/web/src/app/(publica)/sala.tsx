"use client";

import Image from "next/image";
import { useState } from "react";
import marco from "./imagenes/marco.webp";
import desenfocada from "./imagenes/sala-desenfocada.webp";
import sala from "./imagenes/sala.webp";

/** Lugar de cada pieza, en fracciones del ancho (y del alto) de su contenedor. */
const MARCO = { izquierda: 0.472, arriba: 0.0803, ancho: 0.35 };
const LUNA = { ancho: 0.374, alto: 0.624, arriba: 0.185 };
const LUNAS = [0.0795, 0.5465];

const pct = (n: number) => `${(n * 100).toFixed(3)}%`;
const ALTO_MARCO = MARCO.ancho * (marco.height / marco.width);

/** La imagen nítida, corrida para que coincida con el fondo que tapa la luna. */
function fondoDe(izquierda: number) {
  const ancho = MARCO.ancho * LUNA.ancho;
  return {
    width: pct(1 / ancho),
    left: pct(-(MARCO.izquierda + MARCO.ancho * izquierda) / ancho),
    top: pct(-(MARCO.arriba / 2 + LUNA.arriba * ALTO_MARCO) / (LUNA.alto * ALTO_MARCO)),
  };
}

const TAMANOS = "(max-width: 1023px) 220vw, 100vw";

/** El fondo está desenfocado y solo se ve claro a través de los lentes. */
export function Sala() {
  const [enPausa, setEnPausa] = useState(false);
  return (
    <div
      className={`relative h-[46svh] min-h-72 overflow-hidden bg-[#7fb0b7] [container-type:size] lg:h-[calc(100svh-17rem)] lg:min-h-[25rem] ${enPausa ? "en-pausa" : ""}`}
    >
      <div className="sala absolute">
        {/* Sin recomprimir: en un degradado tan suave se notarían los bloques. */}
        <Image
          src={desenfocada}
          fill
          unoptimized
          preload
          alt="Repisa con libros y un florero junto a un cartel para medir la vista con las letras de Ares Vision, que se ve nítido a través de unos lentes verdes."
        />
        <div
          className="lentes absolute"
          style={{
            left: pct(MARCO.izquierda),
            top: pct(MARCO.arriba),
            width: pct(MARCO.ancho),
            aspectRatio: `${marco.width} / ${marco.height}`,
          }}
        >
          {LUNAS.map((izquierda) => (
            <div
              key={izquierda}
              className="absolute overflow-hidden rounded-[46%]"
              style={{
                left: pct(izquierda),
                top: pct(LUNA.arriba),
                width: pct(LUNA.ancho),
                height: pct(LUNA.alto),
              }}
            >
              <div className="fondo absolute aspect-[2]" style={fondoDe(izquierda)}>
                <Image src={sala} alt="" fill sizes={TAMANOS} preload className="object-cover" />
              </div>
              <div className="absolute inset-0 bg-linear-120 from-white/25 via-transparent via-35% to-white/10" />
            </div>
          ))}
          <Image src={marco} alt="" fill sizes="(max-width: 1023px) 80vw, 35vw" preload />
        </div>
      </div>
      <button
        type="button"
        onClick={() => setEnPausa(!enPausa)}
        aria-pressed={enPausa}
        aria-label="Pausar la animación"
        className="absolute bottom-3 left-3 flex size-11 items-center justify-center rounded-full bg-white/70 text-noche hover:bg-white motion-reduce:hidden"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="size-5">
          <path d={enPausa ? "M8 5v14l11-7Z" : "M7 5h4v14H7ZM13 5h4v14h-4Z"} />
        </svg>
      </button>
    </div>
  );
}

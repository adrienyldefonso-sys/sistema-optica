"use client";

import { useRef, type PointerEvent } from "react";

const FILAS = [
  ["A", "text-[7rem] sm:text-[9rem]"],
  ["R E", "text-[4.6rem] sm:text-[6rem]"],
  ["S V I", "text-[3.2rem] sm:text-[4.2rem]"],
  ["S I O N", "text-[2.2rem] sm:text-[2.9rem]"],
  ["M I R A B I E N", "mt-5 text-[1.3rem] sm:mt-8 sm:text-[1.7rem]"],
];

/** La tabla de letras del examen, borrosa salvo donde está la luna. Se mueve con el puntero. */
export function Optotipo() {
  const marco = useRef<HTMLDivElement>(null);

  function mover(evento: PointerEvent<HTMLDivElement>) {
    const caja = evento.currentTarget.getBoundingClientRect();
    marco.current?.style.setProperty("--x", `${evento.clientX - caja.left}px`);
    marco.current?.style.setProperty("--y", `${evento.clientY - caja.top}px`);
  }

  return (
    <div
      ref={marco}
      aria-hidden
      onPointerMove={mover}
      onPointerDown={mover}
      className="relative h-full min-h-[27rem] touch-pan-y overflow-hidden bg-[#eef6f7] text-tinta select-none [--r:7rem] [--x:50%] [--y:59%] sm:min-h-[36rem] sm:[--r:9.4rem]"
    >
      <Letras className="opacity-45 blur-[7px]" />
      <Letras className="bg-white [clip-path:circle(var(--r)_at_var(--x)_var(--y))]" />
      <div className="absolute top-(--y) left-(--x) size-[calc(var(--r)*2)] -translate-x-1/2 -translate-y-1/2 rounded-full border-[6px] border-marca bg-[linear-gradient(135deg,rgb(255_255_255/0.5),transparent_35%,transparent_70%,rgb(64_170_190/0.22))]" />
    </div>
  );
}

function Letras({ className }: { className: string }) {
  return (
    <div
      className={`absolute inset-0 flex flex-col items-center justify-center gap-3 font-bold ${className}`}
    >
      {FILAS.map(([letras, tamano]) => (
        <span key={letras} className={`${tamano} leading-none whitespace-nowrap`}>
          {letras}
        </span>
      ))}
    </div>
  );
}

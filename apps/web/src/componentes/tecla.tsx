import type { ReactNode } from "react";

/** El dibujo de una tecla. En el celular no hay teclado, así que no aparece. */
export function Tecla({ children, enOscuro }: { children: ReactNode; enOscuro?: boolean }) {
  return (
    <kbd
      className={`hidden rounded border px-1.5 py-0.5 font-sans text-xs font-medium whitespace-nowrap md:inline-block ${
        enOscuro ? "border-white/40 text-white" : "border-linea bg-lienzo text-tenue"
      }`}
    >
      {children}
    </kbd>
  );
}

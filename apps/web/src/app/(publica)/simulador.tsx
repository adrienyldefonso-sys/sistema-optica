import Image, { type StaticImageData } from "next/image";
import borrosa from "./imagenes/lectura-desenfocada.webp";
import nitida from "./imagenes/lectura.webp";
import marco from "./imagenes/marco.webp";
import { LUNA, LUNAS, pct } from "./marco";

export type Diseno = "lejos" | "cerca" | "bifocal" | "multifocal";
export type Tratamiento = "blanca" | "antirreflejo" | "azul" | "fotocromatica";

/** El segmento de cerca de un bifocal: borde superior recto. */
const SEGMENTO = "M22 66H78V76Q76 97 50 97T22 76Z";
const mascara = (forma: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">${forma}</svg>`,
  )}")`;

/** Qué parte de cada luna enfoca. El cartel está arriba y el libro, abajo. */
const LEJOS = "linear-gradient(#000 61%, transparent 67%)";
const ZONAS: Record<Diseno, string> = {
  lejos: LEJOS,
  cerca: "linear-gradient(transparent 61%, #000 67%)",
  bifocal: `${LEJOS}, ${mascara(`<path d="${SEGMENTO}"/>`)}`,
  multifocal: `${LEJOS}, radial-gradient(36% 34% at 50% 86%, #000 62%, transparent)`,
};

const TINTES: Record<Tratamiento, { reflejo: string; fuerza: number; tinte?: string }> = {
  blanca: { reflejo: "#ffffff", fuerza: 0.62 },
  antirreflejo: { reflejo: "#7fe3b4", fuerza: 0.14 },
  azul: { reflejo: "#6f8bff", fuerza: 0.16, tinte: "rgb(255 243 214 / 0.55)" },
  fotocromatica: { reflejo: "#6f8bff", fuerza: 0.1, tinte: "rgb(88 104 110 / 0.8)" },
};

/** Lo que se ve a través de unos lentes. Es una ilustración, no una medida. */
export function Simulador({
  diseno,
  tratamiento = "antirreflejo",
  sizes,
}: {
  diseno: Diseno;
  tratamiento?: Tratamiento;
  sizes: string;
}) {
  const { reflejo, fuerza, tinte } = TINTES[tratamiento];
  return (
    <div
      aria-hidden
      className="relative overflow-hidden"
      style={{ aspectRatio: `${marco.width} / ${marco.height}` }}
    >
      <Foto src={borrosa} sizes={sizes} />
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
          <div className="absolute inset-0" style={{ maskImage: ZONAS[diseno], maskSize: "100% 100%" }}>
            <div
              className="absolute"
              style={{
                width: pct(1 / LUNA.ancho),
                height: pct(1 / LUNA.alto),
                left: pct(-izquierda / LUNA.ancho),
                top: pct(-LUNA.arriba / LUNA.alto),
              }}
            >
              <Foto src={nitida} sizes={sizes} />
            </div>
          </div>
          <div
            className="absolute inset-0 mix-blend-multiply transition-colors duration-700"
            style={{ backgroundColor: tinte ?? "transparent" }}
          />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
            {/* El reflejo de una ventana. */}
            <g fill={reflejo} opacity={fuerza} className="transition-opacity duration-500">
              <path d="M13 22 34 14 37 34 15 40ZM37 13 53 9 55 30 40 33ZM15 44 37 38 39 55 18 59ZM41 37 56 34 57 50 43 54Z" />
              <path d="M84 60Q82 76 70 86 80 72 81 58Z" />
            </g>
            {diseno === "bifocal" && (
              <path
                d={SEGMENTO}
                fill="rgb(255 255 255 / 0.12)"
                stroke="#0b2f3a"
                strokeOpacity="0.6"
                strokeWidth="1.6"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>
        </div>
      ))}
      <Image src={marco} alt="" fill sizes={sizes} />
    </div>
  );
}

/** La misma escena a simple vista, con lo que se ve borroso según el ojo. */
export function Escena({
  falla,
  sizes,
}: {
  falla: "miopia" | "hipermetropia" | "astigmatismo";
  sizes: string;
}) {
  return (
    <div aria-hidden className="relative aspect-[2] overflow-hidden rounded-2xl">
      <Foto src={nitida} sizes={sizes} />
      {falla === "astigmatismo" ? (
        [-1, 1].map((lado) => (
          <div
            key={lado}
            className="absolute inset-0 opacity-45 blur-[1px]"
            style={{ transform: `translate(${lado * 0.8}%, ${lado * 0.9}%)` }}
          >
            <Foto src={nitida} sizes={sizes} />
          </div>
        ))
      ) : (
        <div
          className="absolute inset-0"
          style={{
            maskImage:
              falla === "miopia"
                ? "linear-gradient(#000 57%, transparent 63%)"
                : "linear-gradient(transparent 57%, #000 63%)",
          }}
        >
          <Foto src={borrosa} sizes={sizes} />
        </div>
      )}
    </div>
  );
}

function Foto({ src, sizes }: { src: StaticImageData; sizes: string }) {
  return <Image src={src} alt="" fill sizes={sizes} className="object-cover" />;
}

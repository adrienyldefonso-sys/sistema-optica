import type { StaticImageData } from "next/image";
import cuidado from "../imagenes/cuidado.webp";
import fotocromatica from "../imagenes/luna-fotocromatica-ancha.webp";
import mesa from "../imagenes/mesa.webp";
import sala from "../imagenes/sala.webp";
import trio from "../imagenes/trio.webp";

type Guia = {
  slug: string;
  titulo: string;
  resumen: string;
  imagen: StaticImageData;
  /** Qué parte de la foto queda a la vista en el encabezado. */
  posicion: string;
};

export const GUIAS = [
  {
    slug: "leer-tu-receta",
    titulo: "Cómo leer tu receta",
    resumen: "Qué significan OD, OI, esfera, cilindro, eje y adición.",
    imagen: mesa,
    posicion: "50% 70%",
  },
  {
    slug: "que-luna-te-conviene",
    titulo: "Qué luna te conviene",
    resumen: "Bifocal o multifocal, resina o alto índice, y qué tratamiento agregar.",
    imagen: fotocromatica,
    posicion: "50% 30%",
  },
  {
    slug: "elegir-tu-montura",
    titulo: "Cómo elegir tu montura",
    resumen: "Las medidas grabadas, los materiales y cómo saber si te queda bien.",
    imagen: trio,
    posicion: "50% 43%",
  },
  {
    slug: "cuidar-tus-lentes",
    titulo: "Cómo cuidar tus lentes",
    resumen: "Limpiarlos sin rayarlos y qué cosas dañan la luna.",
    imagen: cuidado,
    posicion: "50% 25%",
  },
  {
    slug: "cuando-medirte-la-vista",
    titulo: "Cuándo medirte la vista",
    resumen: "Señales para venir pronto y señales para ir a emergencia.",
    imagen: sala,
    posicion: "50% 0%",
  },
] as const satisfies Guia[];

export type Slug = (typeof GUIAS)[number]["slug"];

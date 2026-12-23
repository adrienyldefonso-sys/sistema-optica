export const GUIAS = [
  {
    slug: "leer-tu-receta",
    titulo: "Cómo leer tu receta",
    resumen: "Qué significan OD, OI, esfera, cilindro, eje y adición.",
  },
  {
    slug: "que-luna-te-conviene",
    titulo: "Qué luna te conviene",
    resumen: "Antirreflejo, filtro azul o fotocromática, según dónde pasas el día.",
  },
  {
    slug: "elegir-tu-montura",
    titulo: "Cómo elegir tu montura",
    resumen: "Las medidas que vienen grabadas y cómo saber si te queda bien.",
  },
  {
    slug: "cuidar-tus-lentes",
    titulo: "Cómo cuidar tus lentes",
    resumen: "Limpiarlos sin rayarlos y qué cosas dañan la luna.",
  },
  {
    slug: "cuando-medirte-la-vista",
    titulo: "Cuándo medirte la vista",
    resumen: "Señales para venir pronto y señales para ir a emergencia.",
  },
] as const;

export type Slug = (typeof GUIAS)[number]["slug"];

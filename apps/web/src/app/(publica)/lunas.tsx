import type { Catalogo } from "@/lib/optica";

/** Qué hace cada tratamiento, en palabras de quien usa los lentes. */
const TRATAMIENTOS: Record<string, string> = {
  Antirreflejo:
    "Reduce los reflejos sobre la luna: molestan menos los faros y las pantallas, y tus ojos se ven mejor.",
  "Filtro de luz azul": "Filtra parte de la luz azul que emiten el sol y las pantallas.",
  Fotocromático: "Se oscurece al sol y vuelve a aclararse en interiores.",
};

type Luna = Catalogo["lunas"][number];

export function TarjetaLuna({ luna }: { luna: Luna }) {
  return (
    <article>
      <Dibujo id={luna.id} tratamientos={luna.tratamientos} />
      <h3 className="mt-5 text-xl font-semibold">{luna.nombre}</h3>
      {luna.material && <p className="text-tenue">{luna.material}</p>}
      <ul className="mt-3 flex flex-col gap-2">
        {luna.tratamientos.map((t) => (
          <li key={t}>
            <strong className="font-medium">{t}.</strong> {TRATAMIENTOS[t]}
          </li>
        ))}
      </ul>
    </article>
  );
}

/** Una luna de frente, con el tinte y el reflejo de sus tratamientos. */
function Dibujo({ id, tratamientos }: { id: string; tratamientos: string[] }) {
  const azul = tratamientos.includes("Filtro de luz azul");
  const oscura = tratamientos.includes("Fotocromático");
  const reflejo = azul ? "#5b7dff" : "#4fc08d";
  const base = `base-${id}`;
  const brillo = `brillo-${id}`;
  return (
    <svg viewBox="0 0 320 220" aria-hidden className="w-full rounded-lg bg-marca-suave">
      <defs>
        <linearGradient id={base} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={oscura ? "#3d4a50" : "#ffffff"} stopOpacity="0.95" />
          <stop offset="1" stopColor={oscura ? "#aebcc0" : "#f1f8f9"} stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id={brillo} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={reflejo} stopOpacity="0.75" />
          <stop offset="1" stopColor={reflejo} stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx="172" cy="196" rx="82" ry="8" fill="#0a3642" opacity="0.13" />
      <path
        d="M78 88C80 48 118 30 166 30c50 0 82 20 82 62 0 52-34 94-84 94-52 0-88-44-86-98Z"
        fill={`url(#${base})`}
        stroke="#0f4c5c"
        strokeWidth="3"
      />
      <path d="M94 88c3-28 30-43 66-44-26 16-45 42-50 82-11-11-17-24-16-38Z" fill={`url(#${brillo})`} />
      <path d="M222 150c10-14 14-32 13-52 6 24 2 44-13 52Z" fill={reflejo} opacity="0.5" />
    </svg>
  );
}

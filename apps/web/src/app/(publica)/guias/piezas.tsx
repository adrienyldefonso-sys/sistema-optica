import type { ReactNode } from "react";

const TONOS = {
  blanco: "bg-white",
  bruma: "bg-bruma",
  noche: "bg-noche text-white",
  verde: "bg-verde text-white",
  azul: "bg-azul text-white",
};

/** Franja de lado a lado: una idea, con su figura al costado. */
export function Franja({
  tono = "blanco",
  titulo,
  figura,
  alReves = false,
  children,
}: {
  tono?: keyof typeof TONOS;
  titulo: string;
  figura?: ReactNode;
  alReves?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={TONOS[tono]}>
      <div
        className={`mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 ${figura ? "grid items-center gap-10 lg:grid-cols-2 lg:gap-16" : ""}`}
      >
        <div className={alReves ? "lg:order-1" : undefined}>
          <h2 className="mb-5 text-4xl leading-[1.02] font-bold tracking-tight text-balance sm:text-5xl">
            {titulo}
          </h2>
          <div className="flex max-w-xl flex-col gap-4 text-lg">{children}</div>
        </div>
        {figura}
      </div>
    </section>
  );
}

/** Ideas cortas, una por tarjeta. */
export function Fichas({
  fichas,
  numeradas = false,
}: {
  fichas: { titulo: string; texto?: ReactNode; figura?: ReactNode }[];
  numeradas?: boolean;
}) {
  const Lista = numeradas ? "ol" : "ul";
  return (
    <Lista className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {fichas.map(({ titulo, texto, figura }, i) => (
        <li key={titulo} className="rounded-3xl bg-white p-6 text-tinta">
          {figura}
          {numeradas && (
            <span aria-hidden className="mb-3 block font-titulo text-5xl leading-none font-bold text-verde">
              {i + 1}
            </span>
          )}
          <h3 className="text-2xl leading-tight font-semibold text-noche">{titulo}</h3>
          {texto && <p className="mt-2 text-base">{texto}</p>}
        </li>
      ))}
    </Lista>
  );
}

import Image from "next/image";
import Link from "next/link";
import { GUIAS } from "./guias";

/** Las guías con su foto. Con un número impar, la primera ocupa todo el ancho. */
export function ListaGuias({ menos }: { menos?: string }) {
  const guias = GUIAS.filter((g) => g.slug !== menos);
  return (
    <ul className="grid gap-5 sm:grid-cols-2">
      {guias.map((guia, i) => {
        const ancha = i === 0 && guias.length % 2 === 1;
        return (
          <li key={guia.slug} className={ancha ? "sm:col-span-2" : undefined}>
            <Link
              href={`/guias/${guia.slug}`}
              className={`group flex h-full flex-col overflow-hidden rounded-3xl bg-noche text-white ${ancha ? "lg:grid lg:grid-cols-[1.4fr_1fr]" : ""}`}
            >
              <span className={`relative block overflow-hidden ${ancha ? "h-56 lg:h-80" : "h-52"}`}>
                <Image
                  src={guia.imagen}
                  alt=""
                  fill
                  sizes={ancha ? "(max-width: 1023px) 100vw, 40rem" : "(max-width: 639px) 100vw, 36rem"}
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </span>
              <span className="flex flex-1 flex-col justify-center gap-2 p-6 sm:p-8">
                <span
                  className={`font-titulo leading-tight font-semibold underline-offset-4 group-hover:underline ${ancha ? "text-3xl sm:text-4xl" : "text-3xl"}`}
                >
                  {guia.titulo}
                </span>
                <span className="text-white/85">{guia.resumen}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

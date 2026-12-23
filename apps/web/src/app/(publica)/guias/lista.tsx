import Link from "next/link";
import { GUIAS } from "./guias";

export function ListaGuias({ menos }: { menos?: string }) {
  return (
    <ul className="border-t border-linea">
      {GUIAS.filter((g) => g.slug !== menos).map((guia) => (
        <li key={guia.slug} className="border-b border-linea">
          <Link
            href={`/guias/${guia.slug}`}
            className="group grid gap-1 py-5 md:grid-cols-2 md:items-baseline md:gap-8"
          >
            <span className="font-titulo text-2xl font-semibold text-noche underline-offset-4 group-hover:underline">
              {guia.titulo}
            </span>
            <span className="text-tenue">{guia.resumen}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

import Link from "next/link";
import { claseBoton } from "./ui";

export function Paginacion({
  pagina,
  paginas,
  total,
  irA,
  nombre = ["registro", "registros"],
  anterior = "Más recientes",
  siguiente = "Más antiguos",
}: {
  pagina: number;
  paginas: number;
  total: number;
  irA: (pagina: number) => string;
  nombre?: [singular: string, plural: string];
  anterior?: string;
  siguiente?: string;
}) {
  return (
    <nav aria-label="Páginas" className="mt-4 flex flex-wrap items-center gap-4">
      {pagina > 1 && (
        <Link href={irA(pagina - 1)} className={claseBoton("secundario")}>
          {anterior}
        </Link>
      )}
      <span className="text-sm text-tenue">
        Página {pagina} de {paginas}, {total} {nombre[total === 1 ? 0 : 1]}
      </span>
      {pagina < paginas && (
        <Link href={irA(pagina + 1)} className={claseBoton("secundario")}>
          {siguiente}
        </Link>
      )}
    </nav>
  );
}

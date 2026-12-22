import Link from "next/link";
import { claseBoton } from "./ui";

export function Paginacion({
  pagina,
  paginas,
  total,
  irA,
}: {
  pagina: number;
  paginas: number;
  total: number;
  irA: (pagina: number) => string;
}) {
  return (
    <nav aria-label="Páginas" className="mt-4 flex items-center gap-4">
      {pagina > 1 && (
        <Link href={irA(pagina - 1)} className={claseBoton("secundario")}>
          Más recientes
        </Link>
      )}
      <span className="text-sm text-tenue">
        Página {pagina} de {paginas}, {total} registros
      </span>
      {pagina < paginas && (
        <Link href={irA(pagina + 1)} className={claseBoton("secundario")}>
          Más antiguos
        </Link>
      )}
    </nav>
  );
}

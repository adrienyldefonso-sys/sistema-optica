import Link from "next/link";
import { claseBoton, Titulo } from "@/componentes/ui";

export default function NoEncontrado() {
  return (
    <>
      <Titulo>No encontramos esta página</Titulo>
      <p className="mb-4 text-tenue">
        Puede que no exista o que tu rol no tenga acceso a ella.
      </p>
      <Link href="/inicio" className={claseBoton()}>
        Volver al inicio
      </Link>
    </>
  );
}

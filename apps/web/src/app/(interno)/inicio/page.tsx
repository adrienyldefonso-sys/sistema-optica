import Link from "next/link";
import { Etiqueta, Titulo } from "@/componentes/ui";
import { MODULOS } from "@/lib/modulos";
import { exigirUsuario, puede } from "@/lib/usuario";

export default async function Inicio() {
  const usuario = await exigirUsuario();
  const modulos = MODULOS.filter(({ modulo }) => puede(usuario, modulo));
  return (
    <>
      <Titulo>Hola, {usuario.nombre}</Titulo>
      <p className="mb-4 text-tenue">Tu rol tiene acceso a estos módulos:</p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {modulos.map(({ modulo, nombre, ruta }) => (
          <li key={modulo}>
            {ruta ? (
              <Link
                href={ruta}
                className="flex min-h-16 items-center rounded-lg border border-linea bg-white px-4 font-medium hover:border-marca"
              >
                {nombre}
              </Link>
            ) : (
              <div className="flex min-h-16 items-center justify-between rounded-lg border border-dashed border-linea px-4 text-tenue">
                {nombre}
                <Etiqueta>En construcción</Etiqueta>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

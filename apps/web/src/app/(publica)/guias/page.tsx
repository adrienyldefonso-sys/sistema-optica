import type { Metadata } from "next";
import { Encabezado } from "../encabezado";
import mesa from "../imagenes/mesa.webp";
import { ListaGuias } from "./lista";

export const metadata: Metadata = {
  title: "Guías para ver mejor",
  description:
    "Cómo leer tu receta, elegir luna y montura, cuidar tus lentes y saber cuándo medirte la vista.",
  alternates: { canonical: "/guias" },
};

export default function Guias() {
  return (
    <>
      <Encabezado imagen={mesa} titulo="Guías para ver mejor">
        Lo que conviene saber antes de elegir tus lentes y después de usarlos.
      </Encabezado>
      <div className="mx-auto max-w-5xl px-4 pb-24 sm:px-6">
        <ListaGuias />
      </div>
    </>
  );
}

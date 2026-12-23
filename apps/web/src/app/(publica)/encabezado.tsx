import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";

/** La misma apertura en todas las páginas: foto de lado a lado y título centrado. */
export function Encabezado({
  imagen,
  posicion = "50% 70%",
  titulo,
  children,
}: {
  imagen: StaticImageData;
  posicion?: string;
  titulo: string;
  children?: ReactNode;
}) {
  return (
    <>
      <div className="relative h-40 overflow-hidden bg-bruma sm:h-56 lg:h-[28vw] lg:max-h-[34rem]">
        <Image
          src={imagen}
          alt=""
          fill
          sizes="100vw"
          preload
          className="object-cover"
          style={{ objectPosition: posicion }}
        />
      </div>
      <div className="mx-auto max-w-3xl px-4 pt-12 pb-10 text-center sm:px-6 sm:pt-16 sm:pb-14">
        <h1 className="text-4xl leading-[1.02] font-bold tracking-tight text-balance text-noche sm:text-5xl">
          {titulo}
        </h1>
        {children && <div className="mt-4 text-lg text-balance text-tenue">{children}</div>}
      </div>
    </>
  );
}

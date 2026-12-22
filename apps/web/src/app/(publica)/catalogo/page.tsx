import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { claseBoton } from "@/componentes/ui";
import { soles } from "@/lib/lunas";
import { type Catalogo, obtenerCatalogo } from "@/lib/optica";
import { TarjetaLuna } from "../lunas";

export const metadata: Metadata = {
  title: "Lunas y monturas",
  description:
    "Lunas antirreflejo, con filtro de luz azul y fotocromáticas, y las monturas que tenemos en tienda.",
  alternates: { canonical: "/catalogo" },
};

export default function PaginaCatalogo() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="mb-10 text-4xl font-semibold tracking-tight">Lunas y monturas</h1>
      <Suspense fallback={<p className="text-tenue">Cargando el catálogo…</p>}>
        <Contenido />
      </Suspense>
    </div>
  );
}

async function Contenido() {
  const catalogo = await obtenerCatalogo();
  if (!catalogo) {
    return <p>No pudimos cargar el catálogo. Intenta de nuevo en unos minutos.</p>;
  }
  const marcas = new Map<string, Catalogo["monturas"]>();
  for (const m of catalogo.monturas) marcas.set(m.marca, [...(marcas.get(m.marca) ?? []), m]);
  return (
    <>
      <section className="mb-16">
        <h2 className="mb-6 text-2xl font-semibold">Lunas</h2>
        <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {catalogo.lunas.map((luna) => (
            <TarjetaLuna key={luna.id} luna={luna} />
          ))}
        </div>
      </section>
      <section className="mb-12">
        <h2 className="mb-6 text-2xl font-semibold">Monturas en tienda</h2>
        {marcas.size === 0 ? (
          <p className="max-w-xl">
            Estamos preparando esta lista. Mientras tanto, pasa por la tienda y pruébate las que
            tenemos.
          </p>
        ) : (
          <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
            {[...marcas].map(([marca, monturas]) => (
              <div key={marca}>
                <h3 className="border-b-2 border-marca pb-2 text-lg font-semibold">{marca}</h3>
                <ul className="divide-y divide-linea">
                  {monturas.map((m) => (
                    <li key={m.id} className="flex items-baseline justify-between gap-4 py-3">
                      <span>
                        <span className="font-medium">{m.modelo}</span>
                        <span className="block text-tenue">
                          {[m.color, m.material, m.talla && `talla ${m.talla}`]
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                      </span>
                      {m.precio !== null && (
                        <span className="whitespace-nowrap">{soles(m.precio)}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
      <Link href="/reservar" className={claseBoton()}>
        Reservar una cita
      </Link>
    </>
  );
}

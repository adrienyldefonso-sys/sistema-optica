import type { Metadata } from "next";
import { Suspense } from "react";
import { soles } from "@/lib/lunas";
import { type Catalogo, obtenerCatalogo } from "@/lib/optica";
import { Encabezado } from "../encabezado";
import trio from "../imagenes/trio.webp";
import { TarjetaLuna } from "../lunas";
import { BotonWhatsapp, ConsultarPorWhatsapp } from "../whatsapp";

export const metadata: Metadata = {
  title: "Lunas y monturas",
  description:
    "Lunas antirreflejo, con filtro de luz azul y fotocromáticas, y las monturas que tenemos en tienda.",
  alternates: { canonical: "/catalogo" },
};

export default function PaginaCatalogo() {
  return (
    <>
      <Encabezado imagen={trio} posicion="50% 43%" titulo="Lunas y monturas">
        Mira lo que tenemos en tienda y consúltanos por WhatsApp lo que te guste.
      </Encabezado>
      <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <Suspense fallback={<p className="text-tenue">Cargando el catálogo…</p>}>
          <Contenido />
        </Suspense>
      </div>
    </>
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
      <section className="mb-20">
        <h2 className="mb-8 text-3xl font-bold tracking-tight text-noche">Lunas</h2>
        <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {catalogo.lunas.map((luna) => (
            <TarjetaLuna key={luna.id} luna={luna} />
          ))}
        </div>
      </section>
      <section className="mb-12">
        <h2 className="mb-8 text-3xl font-bold tracking-tight text-noche">Monturas en tienda</h2>
        {marcas.size === 0 ? (
          <p className="max-w-xl">
            Estamos preparando esta lista. Mientras tanto, pasa por la tienda y pruébate las que
            tenemos.
          </p>
        ) : (
          <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
            {[...marcas].map(([marca, monturas]) => (
              <div key={marca}>
                <h3 className="border-b-2 border-verde pb-2 text-xl font-semibold">{marca}</h3>
                <ul className="divide-y divide-linea">
                  {monturas.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-4 py-2">
                      <span className="flex-1">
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
                      <ConsultarPorWhatsapp
                        mensaje={`Hola, me interesa la montura ${[m.marca, m.modelo, m.color].filter(Boolean).join(" ")}. ¿La tienen?`}
                      >
                        Consultar<span className="sr-only"> por {m.modelo}</span>
                      </ConsultarPorWhatsapp>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
      <BotonWhatsapp>Reservar por WhatsApp</BotonWhatsapp>
    </>
  );
}

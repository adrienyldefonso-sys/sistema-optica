import type { Metadata } from "next";
import { Suspense } from "react";
import { soles } from "@/lib/lunas";
import { type Catalogo, obtenerCatalogo, obtenerOptica } from "@/lib/optica";
import { Encabezado } from "../encabezado";
import { claseSeccion, claseTitulo } from "../estilos";
import trio from "../imagenes/trio.webp";
import { TarjetaLuna } from "../lunas";
import { LunasAPedido } from "../lunas-a-pedido";
import { Marcas } from "../marcas";
import { Probador } from "../probador";
import { BotonWhatsapp, ConsultarPorWhatsapp } from "../whatsapp";

export const metadata: Metadata = {
  title: "Lunas y monturas",
  description:
    "Compara lunas de resina, antirreflejo, con filtro azul, fotocromáticas, bifocales, multifocales y de alto índice, y mira nuestras marcas de monturas.",
  alternates: { canonical: "/catalogo" },
};

export default function PaginaCatalogo() {
  return (
    <>
      <Encabezado imagen={trio} posicion="50% 43%" titulo="Lunas y monturas">
        Arma tu luna, compara cómo se ve y consúltanos por WhatsApp.
      </Encabezado>

      <section className="bg-noche text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className={`${claseTitulo} mb-10`}>Mira a través de cada luna</h2>
          <Probador whatsapp={obtenerOptica().then((o) => o?.whatsapp ?? null)} />
        </div>
      </section>

      <Suspense>
        <LunasPropias />
      </Suspense>

      <section className="bg-bruma">
        <div className={claseSeccion}>
          <h2 className={`${claseTitulo} mb-4 text-noche`}>También las hacemos a pedido</h2>
          <p className="mb-12 max-w-2xl text-lg">
            Se preparan según tu receta. Escríbenos y te decimos el precio y cuánto demoran.
          </p>
          <LunasAPedido />
        </div>
      </section>

      <Suspense>
        <Marcas />
      </Suspense>

      <Suspense>
        <Monturas />
      </Suspense>

      <section className={`${claseSeccion} text-center`}>
        <h2 className={`${claseTitulo} mb-6 text-noche`}>¿No sabes cuál elegir?</h2>
        <p className="mx-auto mb-8 max-w-xl text-lg">
          Ven a medirte la vista. Con tu receta en la mano es más fácil decidir.
        </p>
        <BotonWhatsapp>Reservar por WhatsApp</BotonWhatsapp>
      </section>
    </>
  );
}

async function LunasPropias() {
  const catalogo = await obtenerCatalogo();
  if (!catalogo?.lunas.length) return null;
  return (
    <section className={claseSeccion}>
      <h2 className={`${claseTitulo} mb-12 text-noche`}>Las que fabricamos en la óptica</h2>
      <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {catalogo.lunas.map((luna) => (
          <TarjetaLuna key={luna.id} luna={luna} />
        ))}
      </div>
    </section>
  );
}

async function Monturas() {
  const catalogo = await obtenerCatalogo();
  if (!catalogo?.monturas.length) return null;
  const marcas = new Map<string, Catalogo["monturas"]>();
  for (const m of catalogo.monturas) marcas.set(m.marca, [...(marcas.get(m.marca) ?? []), m]);
  return (
    <section className={claseSeccion}>
      <h2 className={`${claseTitulo} mb-10 text-noche`}>Modelos que hay hoy en tienda</h2>
      <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
        {[...marcas].map(([marca, monturas]) => (
          <div key={marca}>
            <h3 className="border-b-2 border-verde pb-2 text-2xl font-semibold">{marca}</h3>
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
    </section>
  );
}

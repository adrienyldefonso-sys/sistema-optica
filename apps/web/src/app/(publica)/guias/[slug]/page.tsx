import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Encabezado } from "../../encabezado";
import { claseSeccion, claseTitulo } from "../../estilos";
import { BotonWhatsapp } from "../../whatsapp";
import { CONTENIDO } from "../contenido";
import { GUIAS } from "../guias";
import { ListaGuias } from "../lista";

type Props = PageProps<"/guias/[slug]">;

export const generateStaticParams = () => GUIAS.map(({ slug }) => ({ slug }));

async function guiaDe(params: Props["params"]) {
  const { slug } = await params;
  return GUIAS.find((g) => g.slug === slug) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, titulo, resumen } = await guiaDe(params);
  return { title: titulo, description: resumen, alternates: { canonical: `/guias/${slug}` } };
}

export default async function Guia({ params }: Props) {
  const { slug, titulo, resumen, imagen, posicion } = await guiaDe(params);
  const Contenido = CONTENIDO[slug];
  return (
    <>
      <Encabezado imagen={imagen} posicion={posicion} titulo={titulo}>
        {resumen}
      </Encabezado>
      <article>
        <Contenido />
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 pt-20 text-center sm:px-6">
          <p className={`${claseTitulo} font-titulo text-noche`}>¿Te quedó una duda?</p>
          <BotonWhatsapp mensaje={`Hola, leí la guía «${titulo}» y tengo una consulta.`}>
            Preguntar por WhatsApp
          </BotonWhatsapp>
          <p className="text-tenue">Esta guía es informativa y no reemplaza una consulta.</p>
        </div>
      </article>
      <section className={claseSeccion}>
        <h2 className={`${claseTitulo} mb-10 text-noche`}>Otras guías</h2>
        <ListaGuias menos={slug} />
      </section>
    </>
  );
}

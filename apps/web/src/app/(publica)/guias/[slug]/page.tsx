import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Encabezado } from "../../encabezado";
import mesa from "../../imagenes/mesa.webp";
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
  const { slug, titulo, resumen } = await guiaDe(params);
  const Contenido = CONTENIDO[slug];
  return (
    <>
      <Encabezado imagen={mesa} titulo={titulo}>
        {resumen}
      </Encabezado>
      <article className="mx-auto flex max-w-2xl flex-col gap-5 px-4 text-lg leading-relaxed sm:px-6 [&_h2]:mt-6 [&_h2]:text-3xl [&_h2]:leading-tight [&_h2]:font-semibold [&_h2]:text-noche [&_li]:pl-1 [&_ol]:flex [&_ol]:list-decimal [&_ol]:flex-col [&_ol]:gap-2 [&_ol]:pl-6 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-2 [&_ul]:pl-6">
        <Contenido />
        <p className="border-t border-linea pt-5 text-base text-tenue">
          Esta guía es informativa y no reemplaza una consulta.
        </p>
        <div>
          <BotonWhatsapp>Reservar por WhatsApp</BotonWhatsapp>
        </div>
      </article>
      <section className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
        <h2 className="mb-6 text-3xl font-bold tracking-tight text-noche">Otras guías</h2>
        <ListaGuias menos={slug} />
      </section>
    </>
  );
}

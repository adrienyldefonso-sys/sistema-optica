import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/componentes/logo";
import { enlaceWhatsapp, obtenerOptica } from "@/lib/optica";

export const metadata: Metadata = {
  title: { default: "Óptica Ares Vision", template: "%s | Óptica Ares Vision" },
  description:
    "Óptica en Av. San Martín, cerca del Mercado 10 de Canto Grande. Medida de la vista, lunas antirreflejo, con filtro azul y fotocromáticas, y monturas.",
  openGraph: { siteName: "Óptica Ares Vision", locale: "es_PE", type: "website" },
};

const claseNav =
  "flex min-h-11 items-center rounded-md px-3 whitespace-nowrap hover:bg-marca-suave";

export default function LayoutPublico({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3 sm:px-6">
        <Link href="/" className="text-tinta">
          <Logo className="h-11" />
        </Link>
        <nav aria-label="Principal" className="-mx-3 flex text-[0.95rem] sm:text-base">
          <Link href="/catalogo" className={claseNav}>
            Lunas y monturas
          </Link>
          <Link href="/pedido" className={claseNav}>
            Mi pedido
          </Link>
          <Link href="/reservar" className={claseNav}>
            Citas
          </Link>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-marca-fuerte text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 md:flex-row md:justify-between">
          <div>
            <Logo className="h-14" />
            <Suspense>
              <Redes />
            </Suspense>
          </div>
          <ul className="flex flex-col [&_a]:flex [&_a]:min-h-11 [&_a]:items-center [&_a]:underline-offset-4 [&_a:hover]:underline">
            <li>
              <Link href="/privacidad">Privacidad de tus datos</Link>
            </li>
            <li>
              <Link href="/login">Acceso del personal</Link>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  );
}

async function Redes() {
  const optica = await obtenerOptica();
  if (!optica) return null;
  const enlaces = [
    optica.whatsapp && ["WhatsApp", enlaceWhatsapp(optica.whatsapp)],
    optica.facebook && ["Facebook", optica.facebook],
    optica.instagram && ["Instagram", optica.instagram],
    optica.tiktok && ["TikTok", optica.tiktok],
  ].filter((e): e is [string, string] => Array.isArray(e));
  if (enlaces.length === 0) return null;
  return (
    <ul className="mt-4 flex flex-wrap gap-x-5">
      {enlaces.map(([nombre, url]) => (
        <li key={nombre}>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center underline underline-offset-4"
          >
            {nombre}
          </a>
        </li>
      ))}
    </ul>
  );
}

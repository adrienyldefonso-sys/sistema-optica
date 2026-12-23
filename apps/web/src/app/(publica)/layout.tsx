import type { Metadata } from "next";
import { League_Spartan } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/componentes/logo";
import { BotonWhatsapp, Redes, WhatsappFlotante } from "./whatsapp";

/** La letra del logo. */
const leagueSpartan = League_Spartan({ variable: "--font-league-spartan", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Óptica Ares Vision", template: "%s | Óptica Ares Vision" },
  description:
    "Óptica en Av. San Martín, cerca del Mercado 10 de Canto Grande. Medida de la vista, lunas antirreflejo, con filtro azul y fotocromáticas, y monturas. Citas por WhatsApp.",
  openGraph: { siteName: "Óptica Ares Vision", locale: "es_PE", type: "website" },
};

const claseNav =
  "flex min-h-11 items-center rounded-full px-3 whitespace-nowrap hover:bg-bruma lg:hover:bg-white/50";

export default function LayoutPublico({ children }: LayoutProps<"/">) {
  return (
    <div
      className={`${leagueSpartan.variable} relative flex flex-1 flex-col bg-white [&_:is(h1,h2,h3)]:font-titulo`}
    >
      <header className="z-10 w-full text-noche lg:absolute lg:top-0">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 px-4 pt-3 pb-1 sm:px-6 lg:max-w-none lg:px-10 lg:py-5">
          <Link href="/">
            <Logo className="h-11 lg:h-14" />
          </Link>
          <div className="sm:order-1 lg:flex lg:items-center lg:gap-3">
            <Suspense>
              <Redes />
            </Suspense>
            <BotonWhatsapp className="max-lg:hidden">Reservar cita</BotonWhatsapp>
          </div>
          <nav
            aria-label="Principal"
            className="-mx-3 flex w-full justify-between font-medium sm:mr-0 sm:ml-auto sm:w-auto"
          >
            <Link href="/catalogo" className={claseNav}>
              Catálogo
            </Link>
            <Link href="/guias" className={claseNav}>
              Guías
            </Link>
            <Link href="/citas" className={claseNav}>
              Citas
            </Link>
            <Link href="/pedido" className={claseNav}>
              Mi pedido
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <WhatsappFlotante />
      <footer className="bg-noche text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-14 pb-24 sm:grid-cols-[1fr_auto_auto] sm:gap-16 sm:px-6">
          <Logo className="h-16" />
          <Suspense>
            <Redes conNombre />
          </Suspense>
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

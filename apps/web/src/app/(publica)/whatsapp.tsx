import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { IconoRed, type Red } from "@/componentes/iconos-redes";
import { enlaceWhatsapp, obtenerOptica, PEDIR_CITA } from "@/lib/optica";

const claseVerde =
  "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-whatsapp px-6 font-semibold text-noche transition-colors hover:bg-[#1fbd5a]";

type Props = { mensaje?: string; className?: string; children: ReactNode };

/** Abre el chat de la óptica. Sin número configurado, lleva a la página de citas. */
export function BotonWhatsapp({ mensaje = PEDIR_CITA, className = "", children }: Props) {
  const clase = `${claseVerde} ${className}`;
  return (
    <Suspense fallback={<SinNumero className={clase}>{children}</SinNumero>}>
      <Chat mensaje={mensaje} className={clase} fijo={<SinNumero className={clase}>{children}</SinNumero>}>
        <IconoRed red="whatsapp" />
        {children}
      </Chat>
    </Suspense>
  );
}

/** Para consultar por un producto. Sin número configurado no se muestra. */
export function ConsultarPorWhatsapp({ mensaje, children }: { mensaje: string; children: ReactNode }) {
  return (
    <Suspense>
      <Chat
        mensaje={mensaje}
        className="inline-flex min-h-11 items-center gap-2 font-medium text-verde underline underline-offset-4 hover:text-noche"
      >
        <IconoRed red="whatsapp" className="size-4" />
        {children}
      </Chat>
    </Suspense>
  );
}

/** Siempre a la mano, en todas las páginas. */
export function WhatsappFlotante() {
  return (
    <Suspense>
      <Chat
        mensaje={PEDIR_CITA}
        className="aparecer fixed right-4 bottom-4 z-20 flex size-14 items-center justify-center rounded-full bg-whatsapp text-noche shadow-lg transition-transform hover:scale-105 sm:right-6 sm:bottom-6"
      >
        <IconoRed red="whatsapp" className="size-7" />
        <span className="sr-only">Escribir por WhatsApp</span>
      </Chat>
    </Suspense>
  );
}

async function Chat({
  mensaje,
  className,
  fijo,
  children,
}: {
  mensaje: string;
  className: string;
  fijo?: ReactNode;
  children: ReactNode;
}) {
  const optica = await obtenerOptica();
  if (!optica?.whatsapp) return fijo ?? null;
  return (
    <a
      href={enlaceWhatsapp(optica.whatsapp, mensaje)}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {children}
    </a>
  );
}

function SinNumero({ className, children }: { className: string; children: ReactNode }) {
  return (
    <Link href="/citas" className={className}>
      {children}
    </Link>
  );
}

const REDES: [Exclude<Red, "whatsapp">, string][] = [
  ["instagram", "Instagram"],
  ["facebook", "Facebook"],
  ["tiktok", "TikTok"],
];

/** Solo las redes que la óptica ya configuró. */
export async function Redes({ conNombre = false }: { conNombre?: boolean }) {
  const optica = await obtenerOptica();
  const redes = REDES.filter(([red]) => optica?.[red]);
  if (!optica || redes.length === 0) return null;
  return (
    <ul className={`flex flex-wrap ${conNombre ? "gap-x-6" : ""}`}>
      {redes.map(([red, nombre]) => (
        <li key={red}>
          <a
            href={optica[red] ?? undefined}
            target="_blank"
            rel="noopener noreferrer"
            className={
              conNombre
                ? "flex min-h-11 items-center gap-2.5 underline-offset-4 hover:underline"
                : "flex size-11 items-center justify-center rounded-full hover:bg-white/50"
            }
          >
            <IconoRed red={red} />
            <span className={conNombre ? undefined : "sr-only"}>{nombre}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

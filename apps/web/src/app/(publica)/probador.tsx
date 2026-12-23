"use client";

import Link from "next/link";
import { type ReactNode, Suspense, use, useState } from "react";
import { IconoRed } from "@/componentes/iconos-redes";
import { enlaceWhatsapp } from "@/lib/whatsapp";
import { claseVerde } from "./estilos";
import { type Diseno, Simulador, type Tratamiento } from "./simulador";

type Opcion<T> = { valor: T; nombre: string; mensaje: string; texto: string };

const DISENOS: Opcion<Diseno>[] = [
  { valor: "lejos", nombre: "De lejos", mensaje: "monofocales para lejos", texto: "Una sola medida en toda la luna. Ves nítido el cartel, no el libro." },
  { valor: "cerca", nombre: "De cerca", mensaje: "monofocales para cerca", texto: "Una sola medida, para leer. Al levantar la vista, lo lejano se ve borroso." },
  { valor: "bifocal", nombre: "Bifocal", mensaje: "bifocales", texto: "Lejos arriba y cerca en la ventanita de abajo. La línea se nota." },
  { valor: "multifocal", nombre: "Multifocal", mensaje: "multifocales", texto: "Lejos, media distancia y cerca, sin línea. A los costados de abajo se ve menos nítido." },
];

const TRATAMIENTOS: Opcion<Tratamiento>[] = [
  { valor: "blanca", nombre: "Resina blanca", mensaje: "resina blanca", texto: "Transparente y sin tratamiento: es la más sencilla y refleja más la luz." },
  { valor: "antirreflejo", nombre: "Antirreflejo", mensaje: "antirreflejo", texto: "Quita buena parte de los reflejos sobre la luna." },
  { valor: "azul", nombre: "Con filtro azul", mensaje: "antirreflejo y filtro azul", texto: "Suma un filtro de luz azul. Deja un reflejo azulado y un tono apenas cálido." },
  { valor: "fotocromatica", nombre: "Fotocromática", mensaje: "antirreflejo, filtro azul y fotocromático", texto: "Así se ve al sol. En interiores vuelve a aclararse." },
];

const MATERIALES: Opcion<"resina" | "alto">[] = [
  { valor: "resina", nombre: "Resina", mensaje: "resina", texto: "La de uso más común. Va bien en medidas bajas y medianas." },
  { valor: "alto", nombre: "Alto índice", mensaje: "alto índice", texto: "Más delgada con la misma medida. Conviene cuando la medida es alta." },
];

const elegida = <T,>(opciones: Opcion<T>[], valor: T) =>
  opciones.find((o) => o.valor === valor) ?? opciones[0];

/** El visitante arma su luna, ve la diferencia y la consulta por WhatsApp. */
export function Probador({ whatsapp }: { whatsapp: Promise<string | null> }) {
  const [diseno, setDiseno] = useState<Diseno>("multifocal");
  const [tratamiento, setTratamiento] = useState<Tratamiento>("antirreflejo");
  const [material, setMaterial] = useState<"resina" | "alto">("resina");
  const d = elegida(DISENOS, diseno);
  const t = elegida(TRATAMIENTOS, tratamiento);
  const m = elegida(MATERIALES, material);
  const mensaje = `Hola, quisiera consultar por lunas ${d.mensaje}, de ${m.mensaje}${
    tratamiento === "blanca" ? " y sin tratamiento" : `, con ${t.mensaje}`
  }.`;
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-12">
      <div>
        <div className="overflow-hidden rounded-3xl">
          <Simulador
            diseno={diseno}
            tratamiento={tratamiento}
            sizes="(max-width: 1023px) 100vw, 60vw"
          />
        </div>
        <p className="mt-3 text-sm text-white/75">
          Ilustración para comparar. Lo que verás depende de tu medida.
        </p>
      </div>
      <div className="flex flex-col gap-6">
        <Opciones titulo="¿Para qué distancia?" nombre="diseno" opciones={DISENOS} valor={diseno} alElegir={setDiseno} />
        <Opciones titulo="¿Con qué tratamiento?" nombre="tratamiento" opciones={TRATAMIENTOS} valor={tratamiento} alElegir={setTratamiento} />
        <Opciones titulo="¿De qué material?" nombre="material" opciones={MATERIALES} valor={material} alElegir={setMaterial}>
          <Grosor alto={material === "alto"} />
        </Opciones>
        <Suspense fallback={<Consultar mensaje={mensaje} />}>
          <ConNumero whatsapp={whatsapp} mensaje={mensaje} />
        </Suspense>
      </div>
    </div>
  );
}

function Opciones<T extends string>({
  titulo,
  nombre,
  opciones,
  valor,
  alElegir,
  children,
}: {
  titulo: string;
  nombre: string;
  opciones: Opcion<T>[];
  valor: T;
  alElegir: (valor: T) => void;
  children?: ReactNode;
}) {
  return (
    <fieldset>
      <legend className="mb-2.5 font-titulo text-xl font-semibold">{titulo}</legend>
      <div className="flex flex-wrap gap-2">
        {opciones.map((o) => (
          <label
            key={o.valor}
            className="flex min-h-11 cursor-pointer items-center rounded-full border border-white/35 px-4 transition-colors hover:border-white has-checked:border-menta has-checked:bg-menta has-checked:font-semibold has-checked:text-noche has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-white"
          >
            <input
              type="radio"
              name={nombre}
              value={o.valor}
              checked={o.valor === valor}
              onChange={() => alElegir(o.valor)}
              className="sr-only"
            />
            {o.nombre}
          </label>
        ))}
      </div>
      <div className="mt-2.5 flex items-center gap-4 sm:min-h-12">
        {children}
        <p aria-live="polite" className="text-white/85">
          {elegida(opciones, valor).texto}
        </p>
      </div>
    </fieldset>
  );
}

/** La luna de perfil: en miopía, el borde es lo más grueso. */
function Grosor({ alto }: { alto: boolean }) {
  return (
    <svg viewBox="0 0 40 80" aria-hidden className="h-16 shrink-0 fill-menta">
      <path
        d={alto ? "M12 4H26Q19 40 26 76H12Q17 40 12 4Z" : "M4 4H34Q21 40 34 76H4Q16 40 4 4Z"}
        className="transition-[d] duration-500"
      />
    </svg>
  );
}

function ConNumero({ whatsapp, mensaje }: { whatsapp: Promise<string | null>; mensaje: string }) {
  const numero = use(whatsapp);
  if (!numero) return <Consultar mensaje={mensaje} />;
  return <Consultar mensaje={mensaje} numero={numero} />;
}

function Consultar({ mensaje, numero }: { mensaje: string; numero?: string }) {
  const contenido = (
    <>
      <IconoRed red="whatsapp" />
      Consultar por esta luna
    </>
  );
  return numero ? (
    <a href={enlaceWhatsapp(numero, mensaje)} target="_blank" rel="noopener noreferrer" className={`${claseVerde} self-start`}>
      {contenido}
    </a>
  ) : (
    <Link href="/citas" className={`${claseVerde} self-start`}>
      {contenido}
    </Link>
  );
}

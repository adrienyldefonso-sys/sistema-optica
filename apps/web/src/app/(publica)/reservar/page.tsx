import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { claseEnlace } from "@/componentes/ui";
import { apiPublica } from "@/lib/api";
import { enlaceWhatsapp, obtenerOptica } from "@/lib/optica";
import { type Disponibilidad, FormularioReserva } from "./formulario";

export const metadata: Metadata = {
  title: "Reservar una cita",
  description: "Elige día y hora para tu medida de la vista en Óptica Ares Vision.",
  alternates: { canonical: "/reservar" },
};

export default function Reservar() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="mb-3 text-4xl font-semibold tracking-tight">Reservar una cita</h1>
      <p className="mb-10 text-lg text-tenue">
        Elige cuándo quieres venir. La óptica te llamará para confirmar.
      </p>
      <Suspense fallback={<p className="text-tenue">Buscando horas libres…</p>}>
        <Horas />
      </Suspense>
    </div>
  );
}

async function Horas() {
  await connection();
  const dias = await apiPublica<Disponibilidad>("/publico/citas/disponibilidad").catch(() => null);
  if (dias?.length) return <FormularioReserva dias={dias} />;
  const optica = await obtenerOptica();
  return (
    <div className="rounded-lg bg-marca-suave p-6">
      <h2 className="mb-2 text-xl font-semibold">
        {dias ? "Por ahora no hay horas para reservar en línea" : "No pudimos cargar las horas"}
      </h2>
      <p>
        {optica?.whatsapp ? (
          <>
            Escríbenos por{" "}
            <a href={enlaceWhatsapp(optica.whatsapp)} className={claseEnlace}>
              WhatsApp
            </a>{" "}
            y coordinamos tu cita.
          </>
        ) : optica?.telefono ? (
          <>
            Llámanos al{" "}
            <a href={`tel:${optica.telefono}`} className={claseEnlace}>
              {optica.telefono}
            </a>{" "}
            y coordinamos tu cita.
          </>
        ) : (
          "Acércate a la tienda y te damos una cita."
        )}
      </p>
    </div>
  );
}

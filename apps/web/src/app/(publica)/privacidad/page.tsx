import type { Metadata } from "next";
import { Suspense } from "react";
import { obtenerOptica } from "@/lib/optica";

export const metadata: Metadata = {
  title: "Privacidad de tus datos",
  description: "Qué datos guarda Óptica Ares Vision, para qué los usa y cómo pedir que los cambie.",
  alternates: { canonical: "/privacidad" },
};

export default function Privacidad() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-12 text-lg sm:px-6 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold">
      <h1 className="text-4xl font-semibold tracking-tight">Privacidad de tus datos</h1>
      <section>
        <h2>Qué guardamos</h2>
        <p>
          Al reservar una cita: tu nombre, tu celular y, si los escribes, tu correo y el motivo. Si te
          atiendes en la óptica, también tu documento, tu historia visual, tus recetas y tus pedidos.
        </p>
      </section>
      <section>
        <h2>Para qué los usamos</h2>
        <p>
          Para confirmar tu cita, atenderte, hacer tus lentes y avisarte cuando estén listos. Si lo
          autorizas, también para recordarte tu control anual. No los usamos para nada más.
        </p>
      </section>
      <section>
        <h2>Consulta de pedidos</h2>
        <p>
          La consulta por código muestra solo el estado y las fechas del pedido, nunca tu nombre ni tu
          receta.
        </p>
      </section>
      <section>
        <h2>Tus derechos</h2>
        <p>
          La Ley 29733 te permite ver tus datos, corregirlos, pedir que los borremos u oponerte a su
          uso. Pídelo en la tienda
          <Suspense fallback=".">
            <Contacto />
          </Suspense>
        </p>
      </section>
    </div>
  );
}

async function Contacto() {
  const optica = await obtenerOptica();
  return optica?.email ? ` o escribe a ${optica.email}.` : ".";
}

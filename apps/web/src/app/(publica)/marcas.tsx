import { obtenerOptica } from "@/lib/optica";
import { claseSeccion, claseTitulo } from "./estilos";
import { BotonWhatsapp } from "./whatsapp";

/** Las marcas se escriben en Página web. */
export async function Marcas() {
  const optica = await obtenerOptica();
  if (!optica?.marcas.length) return null;
  return (
    <section className="bg-verde text-white">
      <div className={claseSeccion}>
        <h2 className={`${claseTitulo} mb-10`}>Marcas de monturas</h2>
        <ul className="grid gap-px overflow-hidden rounded-3xl bg-white/25 sm:grid-cols-2">
          {optica.marcas.map((marca) => (
            <li
              key={marca}
              className="flex min-h-32 items-center justify-center bg-verde px-6 py-8 text-center font-titulo text-3xl font-semibold sm:min-h-40 sm:text-4xl sm:last:odd:col-span-2"
            >
              {marca}
            </li>
          ))}
        </ul>
        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
          <BotonWhatsapp mensaje="Hola, quisiera saber qué marcas y modelos de monturas tienen.">
            Preguntar por un modelo
          </BotonWhatsapp>
          <p>Los modelos cambian seguido. Pasa por la tienda y pruébatelos.</p>
        </div>
      </div>
    </section>
  );
}

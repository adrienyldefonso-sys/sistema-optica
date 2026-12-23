import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import cuidado from "../imagenes/cuidado.webp";
import marco from "../imagenes/marco.webp";
import { Comparacion } from "../lunas-a-pedido";
import { Escena, Simulador } from "../simulador";
import type { Slug } from "./guias";
import { Fichas, Franja } from "./piezas";

const MEDIA = "(max-width: 1023px) 100vw, 36rem";

const COLUMNAS = [
  ["Esfera", "−2.00", "−1.75", "text-menta"],
  ["Cilindro", "−0.50", "", "text-[#9fd0f5]"],
  ["Eje", "180", "", "text-[#9fd0f5]"],
  ["Adición", "+1.50", "+1.50", "text-[#ffd98a]"],
];

function Receta() {
  return (
    <>
      <section className="bg-noche text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="mb-3 text-4xl leading-[1.02] font-bold tracking-tight sm:text-5xl">
            Una fila por ojo
          </h2>
          <p className="mb-10 max-w-xl text-lg text-white/85">
            OD es el ojo derecho y OI, el izquierdo. Esta receta es un ejemplo.
          </p>
          <table className="w-full table-fixed text-center font-titulo tabular-nums [&_td]:py-5 [&_th]:py-3 sm:[&_td]:py-8">
            <thead>
              <tr className="text-sm sm:text-xl">
                <th scope="col" className="w-[14%]">
                  <span className="sr-only">Ojo</span>
                </th>
                {COLUMNAS.map(([nombre, , , color]) => (
                  <th key={nombre} scope="col" className={`font-semibold ${color}`}>
                    {nombre}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                ["OD", 1],
                ["OI", 2],
              ].map(([ojo, fila]) => (
                <tr key={ojo} className="border-t border-white/25">
                  <th scope="row" className="text-xl font-bold sm:text-4xl">
                    {ojo}
                  </th>
                  {COLUMNAS.map((columna) => (
                    <td key={columna[0]} className={`text-2xl font-bold sm:text-6xl ${columna[3]}`}>
                      {columna[Number(fila)] || (
                        <span className="font-sans text-sm font-normal text-white/70 sm:text-lg">
                          sin valor
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Franja
        titulo="Esfera: cuánto y hacia dónde"
        alReves
        figura={
          <div className="flex flex-col gap-5">
            <figure>
              <Escena falla="miopia" sizes={MEDIA} />
              <figcaption className="mt-2 font-medium">Con miopía (−): lo lejano se ve borroso</figcaption>
            </figure>
            <figure>
              <Escena falla="hipermetropia" sizes={MEDIA} />
              <figcaption className="mt-2 font-medium">Con hipermetropía (+): cuesta más de cerca</figcaption>
            </figure>
          </div>
        }
      >
        <p>
          Es la potencia principal, en dioptrías. El signo menos corrige la miopía y el signo más, la
          hipermetropía.
        </p>
        <p>Mientras más lejos de cero está el número, mayor es la medida.</p>
      </Franja>

      <Franja
        tono="azul"
        titulo="Cilindro y eje: el astigmatismo"
        figura={
          <div className="flex flex-col gap-5">
            <figure>
              <Escena falla="astigmatismo" sizes={MEDIA} />
              <figcaption className="mt-2 font-medium">Con astigmatismo: los bordes se duplican o se alargan</figcaption>
            </figure>
            <Transportador />
          </div>
        }
      >
        <p>Van siempre juntos. El cilindro dice cuánto astigmatismo hay que corregir.</p>
        <p>El eje dice en qué dirección, de 1 a 180 grados, como en un transportador.</p>
        <p>Si las dos casillas están vacías, ese ojo no necesita esta corrección.</p>
      </Franja>

      <Franja
        tono="bruma"
        titulo="Adición: la ayuda para leer"
        alReves
        figura={
          <div className="overflow-hidden rounded-3xl">
            <Simulador diseno="bifocal" sizes={MEDIA} />
          </div>
        }
      >
        <p>
          Es la potencia extra para ver de cerca, en la parte baja de los bifocales y multifocales.
          Siempre es positiva.
        </p>
        <p>Suele hacer falta desde los 40 años, cuando aparece la presbicia.</p>
      </Franja>

      <Franja titulo="Distancia pupilar" figura={<Pupilas />}>
        <p>
          Puede figurar como DP o DIP. Son los milímetros entre tus pupilas y sirven para centrar cada
          luna frente a tu ojo.
        </p>
        <p>
          Una medida más alta no significa que tus ojos estén enfermos. Y una receta sin cambios no
          reemplaza la revisión del ojo.
        </p>
      </Franja>
    </>
  );
}

/** El eje de un cilindro sobre la escala de 0 a 180 grados. */
function Transportador() {
  const punto = (grados: number, radio: number) => {
    const r = (grados * Math.PI) / 180;
    return `${(200 + radio * Math.cos(r)).toFixed(1)} ${(190 - radio * Math.sin(r)).toFixed(1)}`;
  };
  return (
    <svg
      viewBox="0 0 400 215"
      role="img"
      aria-label="Escala del eje: 180 es horizontal y 90 es vertical."
      className="w-full rounded-2xl bg-white/10"
    >
      <path d={`M${punto(180, 140)}A140 140 0 0 1 ${punto(0, 140)}`} fill="none" stroke="#fff" strokeWidth="3" />
      {Array.from({ length: 19 }, (_, i) => i * 10).map((g) => (
        <path key={g} d={`M${punto(g, 140)}L${punto(g, g % 30 ? 130 : 120)}`} stroke="#fff" strokeWidth="2.5" />
      ))}
      <path d={`M${punto(180, 112)}L${punto(0, 112)}`} stroke="#8fd9c6" strokeWidth="7" strokeLinecap="round" />
      <path d={`M${punto(90, 104)}L200 190`} stroke="#fff" strokeWidth="3" strokeDasharray="7 8" />
      <g fill="#fff" fontSize="22" fontWeight="600" textAnchor="middle" className="font-titulo">
        <text x="200" y="38">90</text>
        <text x="32" y="197">180</text>
        <text x="368" y="197">0</text>
      </g>
    </svg>
  );
}

function Pupilas() {
  return (
    <div
      role="img"
      aria-label="Unos lentes de frente con una línea que une el centro de las dos pupilas."
      className="relative rounded-3xl bg-bruma p-6"
    >
      <div className="relative" style={{ aspectRatio: `${marco.width} / ${marco.height}` }}>
        <Image src={marco} alt="" fill sizes={MEDIA} />
        <svg viewBox="0 0 1600 854" className="absolute inset-0 size-full">
          <g fill="#155a8c">
            <circle cx="446" cy="424" r="62" />
            <circle cx="1154" cy="424" r="62" />
          </g>
          <g fill="#0b2f3a">
            <circle cx="446" cy="424" r="28" />
            <circle cx="1154" cy="424" r="28" />
          </g>
          <path d="M446 424V610H1154V424" fill="none" stroke="#17705f" strokeWidth="9" strokeDasharray="22 16" />
          <text x="800" y="710" fill="#17705f" fontSize="78" fontWeight="700" textAnchor="middle" className="font-titulo">
            DP
          </text>
        </svg>
      </div>
    </div>
  );
}

const claseLlamada =
  "inline-flex min-h-12 items-center self-start rounded-full bg-menta px-6 font-semibold text-noche hover:bg-white";

function Luna() {
  return (
    <>
      <Franja
        tono="noche"
        titulo="Primero, para qué distancia"
        figura={
          <div className="overflow-hidden rounded-3xl">
            <Simulador diseno="multifocal" sizes={MEDIA} />
          </div>
        }
      >
        <p>
          Si tu receta no tiene adición, te basta una luna con una sola medida. Si la tiene, puedes
          elegir entre bifocal, multifocal o dos pares de lentes.
        </p>
        <Link href="/catalogo" className={claseLlamada}>
          Comparar en el probador
        </Link>
      </Franja>

      <Franja tono="bruma" titulo="¿Bifocal o multifocal?">
        <table className="w-full table-fixed text-left text-base [&_td]:border-t [&_td]:border-verde/30 [&_td]:py-3 [&_td]:pr-4 [&_th]:py-3 [&_th]:pr-4 [&_thead_th]:font-titulo [&_thead_th]:text-xl sm:[&_thead_th]:text-2xl [&_tbody_th]:border-t [&_tbody_th]:border-verde/30 [&_tbody_th]:font-semibold">
            <thead>
              <tr>
                <td className="border-0!" />
                <th scope="col">Bifocal</th>
                <th scope="col">Multifocal</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Distancias</th>
                <td>Lejos y cerca</td>
                <td>Lejos, media y cerca</td>
              </tr>
              <tr>
                <th scope="row">Se nota</th>
                <td>Sí, una línea</td>
                <td>No</td>
              </tr>
              <tr>
                <th scope="row">Al bajar la vista</th>
                <td>La imagen salta</td>
                <td>El cambio es gradual</td>
              </tr>
              <tr>
                <th scope="row">A los costados</th>
                <td>Nítido</td>
                <td>Menos nítido abajo</td>
              </tr>
            </tbody>
        </table>
        <p>
          Con multifocales, al inicio puedes sentir que los costados se mueven. Suele pasar en unos
          días de uso seguido. Si no pasa, vuelve para revisar el centrado y la medida.
        </p>
      </Franja>

      <Franja
        tono="azul"
        titulo="Luego, el material"
        alReves
        figura={
          <div className="overflow-hidden rounded-3xl border border-white/30">
            <Comparacion />
          </div>
        }
      >
        <p>
          <strong>Resina:</strong> se ve muy bien a través de ella y es la más económica. En medidas
          altas sale gruesa.
        </p>
        <p>
          <strong>Alto índice:</strong> dobla más la luz, así que con la misma medida sale más
          delgada. Suele valer la pena desde unas 4 dioptrías. Pídela con antirreflejo, porque refleja
          más que la resina.
        </p>
      </Franja>

      <section className="bg-verde text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="mb-8 text-4xl leading-[1.02] font-bold tracking-tight sm:text-5xl">
            Al final, el tratamiento
          </h2>
          <Fichas
            fichas={[
              {
                titulo: "Antirreflejo",
                texto:
                  "Quita buena parte de los reflejos. Ayuda si manejas de noche o hablas frente a otras personas.",
              },
              {
                titulo: "Filtro azul",
                texto:
                  "Deja pasar menos luz azul. Los estudios no han demostrado que evite el cansancio: ayuda más descansar la vista cada 20 minutos.",
              },
              {
                titulo: "Fotocromática",
                texto:
                  "Se oscurece al sol y se aclara bajo techo. Dentro del auto oscurece menos, porque el parabrisas detiene gran parte de los rayos que la activan.",
              },
            ]}
          />
        </div>
      </section>
    </>
  );
}

function Montura() {
  return (
    <>
      <Franja tono="noche" titulo="Tres números que ya tienes" figura={<Medidas />}>
        <p>
          Mira la parte interior de la varilla de tus lentes. Suele decir algo como 52-18-140, en
          milímetros.
        </p>
        <ul className="flex flex-col gap-2">
          <li>
            <strong className="text-menta">52, el calibre:</strong> el ancho de cada luna.
          </li>
          <li>
            <strong className="text-menta">18, el puente:</strong> la separación sobre la nariz.
          </li>
          <li>
            <strong className="text-menta">140, la varilla:</strong> el largo hasta detrás de la oreja.
          </li>
        </ul>
        <p>Si tus lentes actuales te quedan cómodos, busca números parecidos.</p>
      </Franja>

      <section className="bg-bruma">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="text-4xl leading-[1.02] font-bold tracking-tight text-noche sm:text-5xl">
            Frente al espejo
          </h2>
          <Fichas
            fichas={[
              { titulo: "Ojos al centro", texto: "Tus ojos quedan cerca del centro de cada luna." },
              { titulo: "Ancho parejo", texto: "El marco es casi tan ancho como tu cara: ni aprieta las sienes ni baila." },
              { titulo: "Firme al bajar", texto: "Se apoya parejo en la nariz y no se resbala cuando miras hacia abajo." },
              { titulo: "Sonríe", texto: "Si toca tus mejillas al sonreír, prueba otro modelo." },
              { titulo: "Medida alta", texto: "Un marco pequeño ayuda a que la luna salga más delgada y liviana." },
              { titulo: "Multifocal", texto: "Busca una luna con buena altura: ahí entran la vista de lejos y la de cerca." },
            ]}
          />
        </div>
      </section>

      <section className="bg-azul text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="text-4xl leading-[1.02] font-bold tracking-tight sm:text-5xl">
            De qué están hechas
          </h2>
          <Fichas
            fichas={[
              { titulo: "Acetato", texto: "Firme y con muchos colores, como el carey. El borde grueso disimula mejor una luna alta." },
              { titulo: "Metal", texto: "Más delgada. Sus plaquetas se ajustan a tu nariz." },
              { titulo: "Al aire", texto: "Muy liviana y casi no se nota. Pide más cuidado, porque la luna va sin borde que la proteja." },
            ]}
          />
          <Link href="/catalogo" className={`${claseLlamada} mt-10`}>
            Ver marcas y modelos
          </Link>
        </div>
      </section>
    </>
  );
}

/** Lentes de frente y varilla, con sus tres medidas. */
function Medidas() {
  return (
    <svg
      viewBox="0 0 640 210"
      role="img"
      aria-label="Dibujo de unos lentes: 52 es el ancho de la luna, 18 el puente y 140 el largo de la varilla."
      className="w-full rounded-3xl bg-bruma"
    >
      <g fill="none" stroke="#0b2f3a" strokeWidth="9">
        <rect x="42" y="78" width="124" height="98" rx="44" />
        <rect x="218" y="78" width="124" height="98" rx="44" />
        <path d="M166 112q26 -20 52 0" />
        <path d="M400 108H560q26 2 36 50" strokeLinecap="round" />
      </g>
      <g stroke="#17705f" strokeWidth="2.5">
        <path d="M47 52H161M47 44v16M161 44v16M171 52H213M171 44v16M213 44v16M400 52H596M400 44v16M596 44v16" />
      </g>
      <g fill="#17705f" fontSize="26" fontWeight="700" textAnchor="middle" className="font-titulo">
        <text x="104" y="38">52</text>
        <text x="192" y="38">18</text>
        <text x="498" y="38">140</text>
      </g>
    </svg>
  );
}

function Cuidado() {
  return (
    <>
      <section className="bg-azul text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="text-4xl leading-[1.02] font-bold tracking-tight sm:text-5xl">
            Límpialos en seis pasos
          </h2>
          <Fichas
            numeradas
            fichas={[
              { titulo: "Lávate las manos" },
              { titulo: "Enjuaga", texto: "Con agua tibia, nunca caliente, para que el polvo no raye." },
              { titulo: "Una gota de jabón", texto: "Lavavajillas suave y sin cremas, en cada luna." },
              { titulo: "Frota con los dedos", texto: "Las lunas, las plaquetas de la nariz y las varillas." },
              { titulo: "Enjuaga otra vez", texto: "Y sacude el agua." },
              { titulo: "Seca con microfibra", texto: "Un paño limpio, lavado sin suavizante." },
            ]}
          />
        </div>
      </section>

      <Franja
        titulo="Lo que daña la luna"
        figura={
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
            <Image src={cuidado} alt="" fill sizes={MEDIA} className="object-cover" />
          </div>
        }
      >
        <ul className="flex flex-col divide-y divide-linea border-y border-linea [&_li]:py-3.5">
          <li>Limpiarla en seco con la ropa o con papel.</li>
          <li>El agua caliente y el calor, como el del tablero de un auto al sol.</li>
          <li>La lejía, el alcohol fuerte, la acetona y los limpiavidrios.</li>
          <li>Dejarla boca abajo sobre la mesa.</li>
        </ul>
      </Franja>

      <Franja tono="bruma" titulo="Para que el marco dure">
        <p>Quítate los lentes con las dos manos, para que no se abra una varilla.</p>
        <p>Guárdalos en su estuche. No los lleves sobre la cabeza.</p>
        <p>
          Si se aflojan o quedan chuecos, no los fuerces: tráelos a la tienda para que los revisemos.
        </p>
      </Franja>
    </>
  );
}

function Cuando() {
  return (
    <>
      <section className="bg-error text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="mb-3 text-4xl leading-[1.02] font-bold tracking-tight sm:text-5xl">
            Ve a emergencia si…
          </h2>
          <p className="max-w-2xl text-lg">
            Una óptica no puede atender estos casos, y esperar puede costarte la vista.
          </p>
          <Fichas
            fichas={[
              { titulo: "Pierdes la visión de golpe", texto: "Aunque sea en un solo ojo." },
              { titulo: "Ves destellos o una sombra", texto: "O aparecen de pronto muchas manchas que flotan." },
              { titulo: "Ves doble de repente" },
              { titulo: "Te duele el ojo y ves borroso" },
              { titulo: "Ves halos en las luces", texto: "Sobre todo si aparecen junto con dolor." },
              { titulo: "Un golpe o un químico", texto: "Si te cayó un químico, enjuaga con mucha agua limpia y ve de inmediato." },
            ]}
          />
        </div>
      </section>

      <Franja
        titulo="Pide una cita pronto si…"
        figura={<Escena falla="miopia" sizes={MEDIA} />}
      >
        <ul className="flex flex-col divide-y divide-linea border-y border-linea [&_li]:py-3.5">
          <li>Entrecierras los ojos para leer un letrero o la pizarra.</li>
          <li>Alejas el celular para poder leer.</li>
          <li>Te duele la cabeza o se te cansa la vista al leer.</li>
          <li>Te molestan más que antes las luces al manejar de noche.</li>
          <li>Tus lentes ya no te ayudan como al inicio.</li>
        </ul>
      </Franja>

      <section className="bg-verde text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="text-4xl leading-[1.02] font-bold tracking-tight sm:text-5xl">
            Aunque veas bien
          </h2>
          <Fichas
            fichas={[
              { titulo: "De 3 a 5 años", texto: "Al menos una revisión en esta edad, y antes si un ojo se le desvía." },
              { titulo: "Desde los 40", texto: "Una revisión completa, porque algunas enfermedades empiezan sin síntomas." },
              { titulo: "Con diabetes", texto: "Un examen de los ojos cada año con el oftalmólogo." },
            ]}
          />
        </div>
      </section>
    </>
  );
}

export const CONTENIDO: Record<Slug, () => ReactNode> = {
  "leer-tu-receta": Receta,
  "que-luna-te-conviene": Luna,
  "elegir-tu-montura": Montura,
  "cuidar-tus-lentes": Cuidado,
  "cuando-medirte-la-vista": Cuando,
};

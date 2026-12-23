import type { ReactNode } from "react";
import type { Slug } from "./guias";

const RECETA = [
  ["OD (derecho)", "−2.00", "−0.50", "180", "+1.50"],
  ["OI (izquierdo)", "−1.75", "", "", "+1.50"],
];

function Receta() {
  return (
    <>
      <p>
        Tu receta es una tabla con una fila por ojo. OD es el derecho y OI, el izquierdo. Esta es una
        de ejemplo:
      </p>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Receta de ejemplo">
        <table className="w-full min-w-md border-collapse text-left tabular-nums [&_td]:border-t [&_td]:border-linea [&_td]:py-3 [&_td]:pr-4 [&_th]:py-3 [&_th]:pr-4 [&_th]:font-semibold">
          <thead>
            <tr>
              {["Ojo", "Esfera", "Cilindro", "Eje", "Adición"].map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {RECETA.map(([ojo, ...valores]) => (
              <tr key={ojo}>
                <th scope="row" className="border-t border-linea">
                  {ojo}
                </th>
                {valores.map((v, i) => (
                  <td key={i}>{v || "Sin valor"}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2>Esfera</h2>
      <p>
        Es la potencia principal, en dioptrías. Con signo menos (−) corrige la miopía: ves borroso de
        lejos. Con signo más (+) corrige la hipermetropía, que suele cansar más de cerca. Mientras
        más lejos de cero, mayor es la medida.
      </p>
      <h2>Cilindro y eje</h2>
      <p>
        Van juntos y corrigen el astigmatismo. El cilindro dice cuánto; el eje, de 1 a 180 grados, en
        qué dirección. Si están vacíos, ese ojo no necesita esa corrección.
      </p>
      <h2>Adición</h2>
      <p>
        Es la potencia extra para ver de cerca, en lentes bifocales o multifocales. Suele hacer falta
        desde los 40 años, por la presbicia.
      </p>
      <h2>Distancia pupilar</h2>
      <p>
        También puede figurar como DP o DIP. Son los milímetros entre tus pupilas y sirven para
        centrar cada luna frente a tu ojo.
      </p>
      <h2>Lo que la receta no dice</h2>
      <p>
        Una medida más alta no significa que tus ojos estén enfermos, y una receta sin cambios no
        reemplaza la revisión del ojo. Si algo no te queda claro, pregúntale al optometrista.
      </p>
    </>
  );
}

function Luna() {
  return (
    <>
      <p>
        La medida corrige tu vista. El tratamiento cambia cómo se comporta la luna con la luz. Piensa
        primero en dónde pasas más horas.
      </p>
      <h2>Si manejas de noche o trabajas frente a otras personas: antirreflejo</h2>
      <p>
        Quita buena parte de los reflejos sobre la luna. Los faros y los focos molestan menos y tus
        ojos se ven mejor en persona y en las fotos.
      </p>
      <h2>Si buscas filtrar parte de la luz azul: filtro azul</h2>
      <p>
        Deja pasar menos luz azul del sol y de las pantallas. Los estudios no han demostrado que
        evite el cansancio de la vista. Frente a la pantalla cansa más enfocar de cerca durante horas
        y parpadear poco. Ayuda descansar: cada 20 minutos, mira algo a unos 6 metros durante 20
        segundos.
      </p>
      <h2>Si entras y sales todo el día: fotocromática</h2>
      <p>
        Se oscurece con el sol y se aclara bajo techo, así que usas un solo par. Tarda un poco en
        cambiar, y dentro del auto oscurece menos porque el parabrisas detiene gran parte de los
        rayos ultravioleta que la activan.
      </p>
      <h2>Se pueden combinar</h2>
      <p>
        Hay lunas que juntan dos o tres tratamientos. Dinos a qué te dedicas y te mostramos las que
        tenemos para tu medida.
      </p>
    </>
  );
}

function Montura() {
  return (
    <>
      <p>
        Mira la parte interior de la varilla de tus lentes: suele tener tres números, por ejemplo
        52-18-140. Son milímetros.
      </p>
      <Medidas />
      <ul>
        <li>
          <strong>52, el calibre:</strong> el ancho de cada luna.
        </li>
        <li>
          <strong>18, el puente:</strong> la separación entre las dos lunas, sobre la nariz.
        </li>
        <li>
          <strong>140, la varilla:</strong> el largo desde la bisagra hasta detrás de la oreja.
        </li>
      </ul>
      <p>Si tus lentes actuales te quedan cómodos, busca números parecidos.</p>
      <h2>Cómo saber si te queda bien</h2>
      <ul>
        <li>Tus ojos quedan cerca del centro de cada luna.</li>
        <li>El ancho del marco es parecido al de tu cara: no aprieta las sienes ni baila.</li>
        <li>Se apoya parejo en la nariz y no se resbala al mirar hacia abajo.</li>
        <li>No toca tus mejillas cuando sonríes.</li>
      </ul>
      <h2>Según tu medida</h2>
      <p>
        Con una medida alta, un marco más pequeño ayuda a que la luna salga más delgada y liviana. Para
        multifocales conviene una luna con altura suficiente, porque ahí entran la vista de lejos y la
        de cerca. Trae tu receta y lo vemos contigo.
      </p>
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
      <h2>Límpialos así</h2>
      <ol>
        <li>Lávate las manos.</li>
        <li>Enjuaga los lentes con agua tibia, nunca caliente, para quitar el polvo.</li>
        <li>Pon una gota de lavavajillas suave, sin cremas, en cada luna.</li>
        <li>Frota con los dedos las lunas, las plaquetas de la nariz y las varillas.</li>
        <li>Enjuaga y sacude el agua.</li>
        <li>Seca con un paño de microfibra limpio.</li>
      </ol>
      <h2>Lo que daña la luna</h2>
      <ul>
        <li>Limpiarla en seco con la ropa o con papel: el polvo la raya.</li>
        <li>El agua caliente y el calor, como el del tablero de un auto al sol.</li>
        <li>La lejía, el alcohol fuerte, la acetona y los limpiavidrios.</li>
        <li>Dejarla apoyada sobre la mesa boca abajo.</li>
      </ul>
      <h2>Para que el marco dure</h2>
      <ul>
        <li>Quítate los lentes con las dos manos, para que no se abra una varilla.</li>
        <li>Guárdalos en su estuche. No los lleves sobre la cabeza.</li>
        <li>Lava también el paño, sin suavizante.</li>
      </ul>
      <p>
        Si se aflojan o quedan chuecos, no los fuerces: tráelos a la tienda para que los revisemos.
      </p>
    </>
  );
}

function Cuando() {
  return (
    <>
      <div className="flex flex-col gap-4 rounded-3xl bg-error-suave p-6">
        <h2 className="mt-0!">Ve a emergencia si…</h2>
        <ul>
          <li>Pierdes la visión de golpe, aunque sea en un solo ojo.</li>
          <li>Ves destellos, muchas manchas nuevas o una sombra que tapa parte de lo que miras.</li>
          <li>Empiezas a ver doble de repente.</li>
          <li>Tienes dolor en el ojo con visión borrosa, o halos alrededor de las luces.</li>
          <li>Te golpeaste el ojo o te cayó un químico.</li>
        </ul>
        <p>Una óptica no puede atender estos casos y esperar puede costarte la vista.</p>
      </div>
      <h2>Pide una cita pronto si…</h2>
      <ul>
        <li>Entrecierras los ojos para leer un letrero o la pizarra.</li>
        <li>Alejas el celular para poder leer.</li>
        <li>Te duele la cabeza o se te cansa la vista al leer.</li>
        <li>Te molestan más que antes las luces al manejar de noche.</li>
        <li>Tus lentes ya no te ayudan como al inicio.</li>
      </ul>
      <h2>Aunque veas bien</h2>
      <ul>
        <li>
          <strong>Niños:</strong> al menos una revisión entre los 3 y los 5 años, y antes si un ojo se
          les desvía.
        </li>
        <li>
          <strong>Desde los 40:</strong> una revisión completa, porque algunas enfermedades empiezan
          sin síntomas.
        </li>
        <li>
          <strong>Con diabetes:</strong> un examen de los ojos cada año con el oftalmólogo.
        </li>
      </ul>
      <p>
        Si ya usas lentes, un control al año sirve para confirmar que tu medida sigue siendo la
        correcta.
      </p>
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

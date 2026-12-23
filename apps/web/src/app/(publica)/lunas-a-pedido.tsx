import type { ReactNode } from "react";
import { Simulador } from "./simulador";
import { ConsultarPorWhatsapp } from "./whatsapp";

const SIZES = "(max-width: 767px) 100vw, 36rem";

const LUNAS: { nombre: string; figura: ReactNode; para: string; cuenta: string }[] = [
  {
    nombre: "Resina blanca",
    figura: <Simulador diseno="lejos" tratamiento="blanca" sizes={SIZES} />,
    para: "Quien necesita algo sencillo, con una medida baja.",
    cuenta: "Es transparente y no lleva tratamiento, por eso refleja más la luz.",
  },
  {
    nombre: "Bifocales con tratamiento",
    figura: <Simulador diseno="bifocal" tratamiento="azul" sizes={SIZES} />,
    para: "Quien ve de lejos y de cerca con medidas distintas y quiere una zona amplia para leer.",
    cuenta: "La ventanita se nota, y la media distancia, como la computadora, queda sin cubrir.",
  },
  {
    nombre: "Multifocales",
    figura: <Simulador diseno="multifocal" sizes={SIZES} />,
    para: "Quien quiere un solo par para manejar, usar la computadora y leer, sin línea visible.",
    cuenta: "Toma unos días acostumbrarse, y a los costados de abajo se ve menos nítido.",
  },
  {
    nombre: "Alto índice",
    figura: <Comparacion />,
    para: "Quien tiene una medida alta y no quiere lunas gruesas.",
    cuenta: "Refleja más la luz que la resina, así que conviene con antirreflejo.",
  },
];

export function LunasAPedido() {
  return (
    <div className="grid gap-x-8 gap-y-14 md:grid-cols-2">
      {LUNAS.map(({ nombre, figura, para, cuenta }) => (
        <article key={nombre}>
          <div className="overflow-hidden rounded-3xl">{figura}</div>
          <h3 className="mt-6 text-3xl font-semibold text-noche">{nombre}</h3>
          <dl className="mt-3 mb-2 flex flex-col gap-2 [&_dt]:inline [&_dt]:font-semibold [&_dd]:inline">
            <div>
              <dt>Para: </dt>
              <dd>{para}</dd>
            </div>
            <div>
              <dt>Ten en cuenta: </dt>
              <dd>{cuenta}</dd>
            </div>
          </dl>
          <ConsultarPorWhatsapp mensaje={`Hola, quisiera saber más sobre las lunas: ${nombre}.`}>
            Consultar<span className="sr-only"> por {nombre}</span>
          </ConsultarPorWhatsapp>
        </article>
      ))}
    </div>
  );
}

/** Dos lunas de perfil con la misma medida. */
export function Comparacion() {
  return (
    <svg
      viewBox="0 0 640 342"
      role="img"
      aria-label="Dos lunas de perfil con la misma medida: la de alto índice es más delgada en el borde que la de resina."
      className="block w-full bg-azul"
    >
      <g fill="#cfe6f5">
        <path d="M150 40H242Q196 150 242 262H150Q188 150 150 40Z" />
        <path d="M412 40H464Q446 150 464 262H412Q440 150 412 40Z" fill="#8fd9c6" />
      </g>
      <g stroke="#fff" strokeWidth="3">
        <path d="M150 24H242M150 16v16M242 16v16M412 24H464M412 16v16M464 16v16" />
      </g>
      <g fill="#fff" fontSize="28" fontWeight="600" textAnchor="middle" className="font-titulo">
        <text x="196" y="308">Resina</text>
        <text x="438" y="308">Alto índice</text>
      </g>
    </svg>
  );
}

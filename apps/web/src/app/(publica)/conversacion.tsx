import { PEDIR_CITA } from "@/lib/whatsapp";

const MENSAJES = [
  { mio: true, texto: PEDIR_CITA },
  { mio: false, texto: "¡Hola! Claro. ¿Qué día te queda bien?" },
  { mio: true, texto: "El sábado en la mañana." },
  { mio: false, texto: "Tengo libre a las 10:00 y a las 11:30. ¿Cuál prefieres?" },
];

export function Conversacion() {
  return (
    <figure className="rounded-3xl bg-[#d3e6e3] p-5 sm:p-8">
      <ul className="flex flex-col gap-3">
        {MENSAJES.map(({ mio, texto }) => (
          <li
            key={texto}
            className={`max-w-[85%] rounded-2xl px-4 py-3 ${
              mio ? "self-end rounded-br-sm bg-[#d9fdd3]" : "self-start rounded-bl-sm bg-white"
            }`}
          >
            <span className="sr-only">{mio ? "Tú: " : "Óptica: "}</span>
            {texto}
          </li>
        ))}
      </ul>
      <figcaption className="mt-5 text-sm text-noche/80">
        Ejemplo de conversación. Las horas libres te las confirma la óptica.
      </figcaption>
    </figure>
  );
}

import { claseBoton } from "@/componentes/ui";
import { enlaceWhatsapp, obtenerOptica } from "@/lib/optica";
import { SITIO } from "@/lib/sitio";

/** Dirección y contacto. Solo muestra lo que la óptica ya completó. */
export async function Ubicacion() {
  const optica = await obtenerOptica();
  if (!optica) return null;
  const sedes = optica.sedes.filter((s) => s.direccion);
  const ficha = {
    "@context": "https://schema.org",
    "@graph": sedes.map((s) => ({
      "@type": "Optician",
      name: "Óptica Ares Vision",
      url: SITIO,
      address: { "@type": "PostalAddress", streetAddress: s.direccion, addressCountry: "PE" },
      ...(optica.telefono && { telephone: optica.telefono }),
      ...(optica.mapa && { hasMap: optica.mapa }),
    })),
  };
  return (
    <div className="flex flex-col gap-5">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ficha).replace(/</g, "\\u003c") }}
      />
      {sedes.map((s) => (
        <address key={s.id} className="text-xl not-italic sm:text-2xl">
          {sedes.length > 1 && <span className="block text-base text-white/80">{s.nombre}</span>}
          {s.direccion}
        </address>
      ))}
      {optica.horario && <p>{optica.horario}</p>}
      <div className="flex flex-wrap gap-3">
        {optica.whatsapp && (
          <a
            href={enlaceWhatsapp(optica.whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className={claseBoton("secundario")}
          >
            Escribir por WhatsApp
          </a>
        )}
        {optica.telefono && (
          <a href={`tel:${optica.telefono}`} className={claseBoton("secundario")}>
            Llamar al {optica.telefono}
          </a>
        )}
        {optica.mapa && (
          <a
            href={optica.mapa}
            target="_blank"
            rel="noopener noreferrer"
            className={claseBoton("secundario")}
          >
            Cómo llegar
          </a>
        )}
      </div>
      {optica.email && (
        <a href={`mailto:${optica.email}`} className="self-start underline underline-offset-4">
          {optica.email}
        </a>
      )}
    </div>
  );
}

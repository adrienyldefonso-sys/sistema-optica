import { claseBoton } from "@/componentes/ui";
import { obtenerOptica } from "@/lib/optica";
import { SITIO } from "@/lib/sitio";
import { BotonWhatsapp } from "./whatsapp";

/** Dirección y contacto. Solo muestra lo que la óptica ya completó. */
export async function Ubicacion() {
  const optica = await obtenerOptica();
  if (!optica) return null;
  const sedes = optica.sedes.filter((s) => s.direccion);
  const enRedes = [optica.facebook, optica.instagram, optica.tiktok].filter((r) => r !== null);
  const ficha = {
    "@context": "https://schema.org",
    "@graph": sedes.map((s) => ({
      "@type": "Optician",
      name: "Óptica Ares Vision",
      url: SITIO,
      address: { "@type": "PostalAddress", streetAddress: s.direccion, addressCountry: "PE" },
      ...(optica.telefono && { telephone: optica.telefono }),
      ...(optica.mapa && { hasMap: optica.mapa }),
      ...(enRedes.length > 0 && { sameAs: enRedes }),
    })),
  };
  return (
    <div className="flex flex-col gap-5">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ficha).replace(/</g, "\\u003c") }}
      />
      {sedes.map((s) => (
        <address key={s.id} className="font-titulo text-3xl leading-tight font-medium not-italic">
          {sedes.length > 1 && <span className="block text-base text-tenue">{s.nombre}</span>}
          {s.direccion}
        </address>
      ))}
      {optica.horario && <p>{optica.horario}</p>}
      <div className="flex flex-wrap gap-3">
        {optica.whatsapp && <BotonWhatsapp>Escribir por WhatsApp</BotonWhatsapp>}
        {optica.telefono && (
          <a href={`tel:${optica.telefono}`} className={`${claseBoton("secundario")} min-h-12 rounded-full px-6`}>
            Llamar al {optica.telefono}
          </a>
        )}
        {optica.mapa && (
          <a
            href={optica.mapa}
            target="_blank"
            rel="noopener noreferrer"
            className={`${claseBoton("secundario")} min-h-12 rounded-full px-6`}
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
